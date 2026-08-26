/**
 * DublajBox stream proxy — Vercel function (PRODUCTION) + dev middleware.
 *
 * TAMAMEN KENDİNE YETEN, saf Node.js CommonJS dosyası. Hiçbir derleyiciye
 * (TypeScript/ncc/esbuild) bağımlı değil, hiçbir modern API kullanmıyor
 * (fetch / AbortSignal.any / Readable.fromWeb YOK) — Node 16 dahil her
 * Vercel runtime'ında çalışır.
 *
 * Neden var: video CDN'leri (srv*.cdnimages*.shop vb.) MASAÜSTÜ tarayıcı
 * User-Agent'larına 404 verir, sadece MOBİL UA kabul eder. Tarayıcı kendi
 * UA'ini değiştiremez; bu endpoint sunucu tarafında mobil UA ile çekip
 * baytları geri aktarır. HLS playlist'leri yeniden yazılır, böylece HER
 * istek (alt playlist, segment, key, altyazı) bu proxy'den akar — telefon
 * ve PC birebir aynı davranır.
 *
 * Kullanım: /api/stream-proxy?u=<mutlak url>
 *           /api/stream-proxy?u=<url>&rs=<başlangıç>&re=<bitiş>
 *           (veya standart `Range` istek başlığı)
 *
 * Çağrı stili: hem klasik Node (req, res) hem modern Web (request->Response)
 * desteklenir; fonksiyon asla fırlatmaz (throw), her durumda cevap üretir.
 */
'use strict';

const http = require('http');
const https = require('https');
const { URL } = require('url');

const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';

const MAX_REWRITE_BYTES = 4 * 1024 * 1024; // bundan büyük "playlist"ler raw akıtılır
const MAX_REDIRECTS = 5;
const UPSTREAM_IDLE_TIMEOUT_MS = 30000;
const MAX_RETRIES = 3;

/* ------------------------------------------------------------------ */
/* Yardımcılar                                                          */
/* ------------------------------------------------------------------ */

function looksLikePlaylistPath(u) {
  return /\.(m3u8?|txt)$/i.test(u.split('?')[0].split('#')[0]);
}

function isPlaylist(target, contentType) {
  if (contentType && /mpegurl|playlist|m3u/i.test(contentType)) return true;
  if (contentType && contentType.includes('text/plain') && looksLikePlaylistPath(target)) return true;
  return false;
}

function rewriteUri(uri, baseUrl, origin) {
  try {
    const abs = new URL(uri, baseUrl).href;
    if (!/^https?:\/\//i.test(abs)) return uri;
    return origin + '/api/stream-proxy?u=' + encodeURIComponent(abs);
  } catch (e) {
    return uri;
  }
}

function rewritePlaylist(text, baseUrl, origin) {
  const out = [];
  for (const rawLine of text.split('\n')) {
    let line = rawLine.replace(/\r$/, '');
    if (!line.trim()) {
      out.push(line);
      continue;
    }
    if (line.charAt(0) === '#') {
      line = line.replace(/URI="([^"]+)"/g, function (_m, uri) {
        return 'URI="' + rewriteUri(uri, baseUrl, origin) + '"';
      });
    } else {
      line = rewriteUri(line, baseUrl, origin);
    }
    out.push(line);
  }
  return out.join('\n');
}

function getOrigin(req) {
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim();
  return proto + '://' + host;
}

function sendJsonError(res, statusCode, text) {
  try {
    if (!res.headersSent) {
      res.statusCode = statusCode;
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Expose-Headers', '*');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    }
    if (!res.writableEnded && !res.destroyed) res.end(text);
  } catch (e) {
    /* hiçbir şey yapılamaz */
  }
}

/* ------------------------------------------------------------------ */
/* Upstream isteği (saf http/https — fetch yok, her Node'da çalışır)    */
/* ------------------------------------------------------------------ */

/**
 * CDN'e tek istek atar. Döndürür: { statusCode, headers, body }
 * body: playlist ise Buffer (yeniden yazılmış), değilse http.IncomingMessage akışı.
 */
function fetchUpstream(targetUrl, rangeHeader, cb) {
  let redirects = 0;

  const attempt = function (url) {
    let u;
    try {
      u = new URL(url);
    } catch (e) {
      return cb(new Error('invalid upstream url'));
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return cb(new Error('unsupported protocol: ' + u.protocol));
    }

    const mod = u.protocol === 'https:' ? https : http;
    const headers = {
      'user-agent': MOBILE_UA,
      accept: '*/*',
      'accept-encoding': 'identity',
      host: u.host,
    };
    if (rangeHeader) headers.range = rangeHeader;

    const req = mod.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port,
        path: u.pathname + u.search,
        method: 'GET',
        headers: headers,
      },
      function (upRes) {
        // Yönlendirme takibi
        if (
          upRes.statusCode >= 300 &&
          upRes.statusCode < 400 &&
          upRes.headers.location &&
          redirects < MAX_REDIRECTS
        ) {
          redirects++;
          const next = new URL(upRes.headers.location, u).href;
          upRes.resume(); // gövdeyi boşalt
          return attempt(next);
        }

        if (upRes.statusCode >= 500) {
          upRes.resume();
          return cb(new Error('upstream HTTP ' + upRes.statusCode));
        }

        const ct = upRes.headers['content-type'] || 'application/octet-stream';
        const outHeaders = {
          'access-control-allow-origin': '*',
          'access-control-expose-headers': '*',
          'cache-control': 'no-store',
          'content-type': ct,
        };
        if (upRes.headers['content-length']) outHeaders['content-length'] = upRes.headers['content-length'];
        if (upRes.headers['content-range']) outHeaders['content-range'] = upRes.headers['content-range'];
        if (upRes.headers['accept-ranges']) outHeaders['accept-ranges'] = upRes.headers['accept-ranges'];

        if (isPlaylist(url, ct)) {
          const cl = Number(upRes.headers['content-length'] || 0);
          if (cl > MAX_REWRITE_BYTES) {
            // Beklenmedik dev "playlist" — raw akıt
            return cb(null, { statusCode: upRes.statusCode, headers: outHeaders, stream: upRes });
          }
          const chunks = [];
          let size = 0;
          let overflow = false;
          upRes.on('data', function (chunk) {
            if (overflow) return;
            size += chunk.length;
            if (size > MAX_REWRITE_BYTES) {
              overflow = true;
              chunks.length = 0;
              upRes.resume();
              return cb(new Error('playlist too large'));
            }
            chunks.push(chunk);
          });
          upRes.on('end', function () {
            if (overflow) return;
            const text = Buffer.concat(chunks).toString('utf8');
            cb(null, { statusCode: upRes.statusCode, headers: outHeaders, text: text });
          });
          upRes.on('error', function (err) {
            cb(err);
          });
        } else {
          cb(null, { statusCode: upRes.statusCode, headers: outHeaders, stream: upRes });
        }
      }
    );

    req.setTimeout(UPSTREAM_IDLE_TIMEOUT_MS, function () {
      req.destroy(new Error('upstream idle timeout'));
    });
    req.on('error', function (err) {
      cb(err);
    });
    req.end();
  };

  attempt(targetUrl);
}

/* ------------------------------------------------------------------ */
/* Ana Node-style handler                                                */
/* ------------------------------------------------------------------ */

function handleNode(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.end();
    return;
  }

  const origin = getOrigin(req);

  let url;
  try {
    url = new URL(req.url || '/', origin + '/');
  } catch (e) {
    return sendJsonError(res, 400, 'bad request');
  }

  const target = url.searchParams.get('u');
  if (!target || !/^https?:\/\//i.test(target)) {
    return sendJsonError(res, 400, 'missing or invalid u');
  }

  // Range: ?rs=&re= sorgu parametreleri YA DA standart Range başlığı
  const rs = url.searchParams.get('rs');
  const re = url.searchParams.get('re');
  let rangeHeader = null;
  if (rs && re && rs !== re) rangeHeader = 'bytes=' + rs + '-' + re;
  else if (req.headers.range) rangeHeader = String(req.headers.range);

  let aborted = false;
  let upstreamRequest = null;
  req.on('close', function () {
    aborted = true;
    if (upstreamRequest && typeof upstreamRequest.destroy === 'function') {
      try {
        upstreamRequest.destroy();
      } catch (e) {
        /* noop */
      }
    }
  });

  // Küçük gecikmeli yeniden denemeler (CDN'ler anlık 5xx/sıfırlama yapabilir)
  let retries = 0;

  const run = function () {
    if (aborted) return;

    fetchUpstream(target, rangeHeader, function (err, result) {
      if (aborted) {
        if (result && result.stream) result.stream.destroy();
        return;
      }
      if (err) {
        retries++;
        if (retries < MAX_RETRIES) {
          return setTimeout(run, 250 * retries);
        }
        return sendJsonError(res, 502, 'stream proxy error: ' + String((err && err.message) || err));
      }

      upstreamRequest = result.stream || null;

      // Başlıkları yaz
      if (!res.headersSent) {
        res.statusCode = result.statusCode;
        for (const k of Object.keys(result.headers || {})) {
          try {
            res.setHeader(k, result.headers[k]);
          } catch (e) {
            /* yoksay */
          }
        }
      }

      // Playlist: yeniden yaz + gönder
      if (typeof result.text === 'string') {
        const rewritten = rewritePlaylist(result.text, target, origin);
        const buf = Buffer.from(rewritten, 'utf8');
        try {
          res.setHeader('Content-Length', String(buf.length));
        } catch (e) {
          /* noop */
        }
        if (!res.writableEnded && !res.destroyed) res.end(buf);
        return;
      }

      // Segment/key/altyazı: akıt (backpressure ile)
      const stream = result.stream;
      if (!stream) {
        if (!res.writableEnded && !res.destroyed) res.end();
        return;
      }
      if (req.method === 'HEAD') {
        stream.destroy();
        if (!res.writableEnded && !res.destroyed) res.end();
        return;
      }
      stream.on('data', function (chunk) {
        if (aborted || res.writableEnded || res.destroyed) {
          stream.destroy();
          return;
        }
        const ok = res.write(chunk);
        if (!ok) {
          stream.pause();
          res.once('drain', function () {
            stream.resume();
          });
        }
      });
      stream.on('end', function () {
        if (!res.writableEnded && !res.destroyed) res.end();
      });
      stream.on('error', function () {
        try {
          if (!res.writableEnded && !res.destroyed) res.destroy();
        } catch (e) {
          /* noop */
        }
      });
    });
  };

  run();
}

/* ------------------------------------------------------------------ */
/* Web-style destek (modern runtime'lar gerekirse)                      */
/* ------------------------------------------------------------------ */

function looksLikeWebRequest(x) {
  return (
    !!x &&
    typeof x === 'object' &&
    typeof x.method === 'string' &&
    typeof x.url === 'string' &&
    !!x.headers &&
    typeof x.headers.get === 'function'
  );
}

async function handleWeb(request) {
  // Web-style çağrı yalnızca modern runtime'larda olur (fetch/Response var).
  if (typeof fetch !== 'function') {
    return { status: 500, body: 'stream proxy: runtime too old for web handlers', headers: {} };
  }
  const url = new URL(request.url);
  const target = url.searchParams.get('u');
  if (!target || !/^https?:\/\//i.test(target)) {
    return new Response('missing or invalid u', {
      status: 400,
      headers: { 'access-control-allow-origin': '*' },
    });
  }
  const rs = url.searchParams.get('rs');
  const re = url.searchParams.get('re');
  let rangeHeader = null;
  if (rs && re && rs !== re) rangeHeader = 'bytes=' + rs + '-' + re;
  else rangeHeader = request.headers.get('range');

  try {
    const upstream = await fetch(target, {
      headers: {
        'user-agent': MOBILE_UA,
        accept: '*/*',
        'accept-encoding': 'identity',
        range: rangeHeader || '',
      },
      redirect: 'follow',
    });
    const ct = upstream.headers.get('content-type') || 'application/octet-stream';
    const headers = new Headers({
      'access-control-allow-origin': '*',
      'access-control-expose-headers': '*',
      'cache-control': 'no-store',
      'content-type': ct,
    });
    const cl = upstream.headers.get('content-length');
    if (cl) headers.set('content-length', cl);
    if (isPlaylist(target, ct)) {
      const text = await upstream.text();
      const rewritten = rewritePlaylist(text, target, url.origin);
      headers.set('content-length', String(Buffer.byteLength(rewritten)));
      return new Response(rewritten, { status: upstream.status, headers });
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (err) {
    return new Response('stream proxy error: ' + String((err && err.message) || err), {
      status: 502,
      headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' },
    });
  }
}

/* ------------------------------------------------------------------ */
/* Giriş noktası — HER çağrı stilini destekler, asla throw etmez        */
/* ------------------------------------------------------------------ */

async function handler(a, b) {
  try {
    // 1) Klasik Node stili: handler(req, res)
    if (b && typeof b.setHeader === 'function') {
      handleNode(a, b);
      return;
    }
    // 2) Modern Web stili: handler(request) -> Response
    if (looksLikeWebRequest(a)) {
      return await handleWeb(a);
    }
    // 3) Beklenmedik çağrı — çökmek yerine açıkla
    try {
      // eslint-disable-next-line no-console
      console.error('[stream-proxy] beklenmeyen çağrı stili:', typeof a, typeof b);
    } catch (e) {
      /* noop */
    }
    return typeof Response === 'function'
      ? new Response('stream proxy: unsupported invocation', { status: 500 })
      : undefined;
  } catch (err) {
    // Mutlak güvenlik ağı: ne olursa olsun cevap üret, asla crash etme.
    try {
      // eslint-disable-next-line no-console
      console.error('[stream-proxy] handler crash:', err);
    } catch (e) {
      /* noop */
    }
    if (b && typeof b.setHeader === 'function') {
      sendJsonError(b, 500, 'stream proxy: internal error');
      return;
    }
    return typeof Response === 'function'
      ? new Response('stream proxy: internal error', {
          status: 500,
          headers: { 'access-control-allow-origin': '*' },
        })
      : undefined;
  }
}

module.exports = handler;
module.exports.default = handler;
