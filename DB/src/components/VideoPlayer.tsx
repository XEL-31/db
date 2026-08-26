import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Volume1,
  Maximize,
  Minimize,
  X,
  Tv,
  Sparkles,
  ArrowRight,
  HelpCircle,
  PictureInPicture,
  Check,
  Gauge,
  Sliders,
  Languages,
  Subtitles,
  Sun,
  SunMedium,
  SunDim,
  FastForward,
  SkipForward,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getImageUrl, getBackdropUrl } from '../services/api';
import type { GithubEpisode } from '../types';

interface AudioTrackOption {
  id: number;
  name: string;
  lang: string;
  label: string;
}

interface QualityLevelOption {
  index: number;
  height: number;
  label: string;
  bitrate?: number;
}

interface SubtitleTrackOption {
  id: string; // 'off' | 'tr_forced' | 'tr' | 'en' | 'tr_cc' | string (hls track index)
  label: string;
  sublabel?: string;
  type: 'off' | 'forced' | 'full' | 'cc' | 'en';
  url?: string;
  hlsTrackId?: number;
}

interface VttCue {
  start: number;
  end: number;
  text: string;
}

function parseVttTime(timeStr: string): number {
  if (!timeStr) return 0;
  const clean = timeStr.trim().replace(/[^\d:.,]/g, '');
  const parts = clean.split(':');
  if (parts.length === 3) {
    const hours = parseFloat(parts[0]) || 0;
    const minutes = parseFloat(parts[1]) || 0;
    const seconds = parseFloat(parts[2].replace(',', '.')) || 0;
    return hours * 3600 + minutes * 60 + seconds;
  }
  if (parts.length === 2) {
    const minutes = parseFloat(parts[0]) || 0;
    const seconds = parseFloat(parts[1].replace(',', '.')) || 0;
    return minutes * 60 + seconds;
  }
  if (parts.length === 1) {
    return parseFloat(parts[0].replace(',', '.')) || 0;
  }
  return 0;
}

function parseWebVtt(vttContent: string): VttCue[] {
  const cues: VttCue[] = [];
  const normalized = vttContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (line.includes('-->')) {
      const parts = line.split('-->');
      const startStr = parts[0].trim();
      const endStr = parts[1].trim().split(/\s+/)[0];
      const start = parseVttTime(startStr);
      const end = parseVttTime(endStr);
      const textLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== '') {
        const cleanLine = lines[i].trim().replace(/<[^>]*>/g, '');
        if (cleanLine) {
          textLines.push(cleanLine);
        }
        i++;
      }
      if (textLines.length > 0 && !isNaN(start) && !isNaN(end) && end > start) {
        cues.push({ start, end, text: textLines.join('\n') });
      }
    } else {
      i++;
    }
  }
  return cues;
}

function getAudioTrackLabel(name: string, lang: string): string {
  const cleanLang = (lang || '').toLowerCase().trim();
  const cleanName = (name || '').toLowerCase().trim();

  if (cleanLang === 'tr' || cleanLang === 'tur' || cleanName.includes('türk') || cleanName.includes('turk')) {
    return 'Türkçe Dublaj';
  }
  if (cleanLang === 'en' || cleanLang === 'eng' || cleanName.includes('eng') || cleanName.includes('ing')) {
    return 'İngilizce (Orijinal)';
  }
  if (cleanLang === 'de' || cleanLang === 'ger' || cleanLang === 'deu' || cleanName.includes('alm')) {
    return 'Almanca Dublaj';
  }
  if (cleanLang === 'fr' || cleanLang === 'fra' || cleanLang === 'fre' || cleanName.includes('fran')) {
    return 'Fransızca Dublaj';
  }
  if (cleanLang === 'es' || cleanLang === 'spa' || cleanName.includes('isp')) {
    return 'İspanyolca Dublaj';
  }
  if (cleanLang === 'it' || cleanLang === 'ita' || cleanName.includes('ital')) {
    return 'İtalyanca Dublaj';
  }
  if (cleanLang === 'ja' || cleanLang === 'jpn' || cleanName.includes('japon')) {
    return 'Japonca';
  }
  if (cleanLang === 'ko' || cleanLang === 'kor' || cleanName.includes('kore')) {
    return 'Korece';
  }
  if (cleanLang === 'ru' || cleanLang === 'rus' || cleanName.includes('rus')) {
    return 'Rusça';
  }
  if (name && name.trim()) {
    return name.trim();
  }
  return `Ses Kanalı (${lang ? lang.toUpperCase() : '1'})`;
}

/* ====================================================================== */
/* UA-GATE WORKARROUND                                                     */
/* Some stream hosts (srv*.cdnimages*.shop etc.) answer 404 to DESKTOP     */
/* browser User-Agents and only serve MOBILE User-Agents. A web page can   */
/* NOT change the User-Agent of its own requests, so such streams are      */
/* routed through the same-origin /api/stream-proxy endpoint, which        */
/* fetches server-side with a mobile UA (see vite.config.ts + api/).       */
/* ====================================================================== */

const streamProxyUrl = (u: string, rs?: number, re?: number): string => {
  let url = `/api/stream-proxy?u=${encodeURIComponent(u)}`;
  if (rs !== undefined && re !== undefined && rs !== re) {
    url += `&rs=${rs}&re=${re}`;
  }
  return url;
};

// Heuristic: does this URL point at an HLS playlist (master/media)?
const isHlsUrl = (url: string): boolean => {
  const clean = url.split('?')[0].toLowerCase();
  return (
    clean.endsWith('.m3u8') ||
    clean.endsWith('.m3u') ||
    clean.endsWith('/master.txt') ||
    clean.includes('/hls/')
  );
};

// Returns true if the URL is directly reachable from THIS browser.
// (Blocked hosts 404 desktop UAs; hosts without CORS headers reject the fetch.)
async function probeDirectAccess(url: string, timeoutMs = 9000): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, { signal: controller.signal, credentials: 'omit' });
    clearTimeout(timer);
    const ok = res.ok;
    safeCancelBody(res.body);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Bir fetch gövdesini güvenle iptal eder. Kilitli (locked) akışlarda
 * cancel() reddedilen bir promise döndürür ve bunu yakalamazsak
 * "Cannot cancel a locked stream" unhandled rejection'ı oluşur.
 */
function safeCancelBody(body: ReadableStream<Uint8Array> | null | undefined): void {
  try {
    if (!body || body.locked) return;
    const p = body.cancel();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch {
    /* noop */
  }
}

// Returns true if the URL is reachable via the same-origin mobile-UA proxy.
async function probeProxyAccess(url: string, timeoutMs = 12000): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(streamProxyUrl(url), { signal: controller.signal, credentials: 'omit' });
    clearTimeout(timer);
    const ok = res.ok;
    if (!ok) {
      try {
        const bodyText = await res.text();
        // eslint-disable-next-line no-console
        console.warn('[probeProxyAccess] HTTP', res.status, bodyText.slice(0, 200), url.slice(0, 100));
      } catch {
        /* ignore */
      }
    }
    safeCancelBody(res.body);
    return ok;
  } catch {
    return false;
  }
}

// Minimal hls.js Loader implementation that routes every playlist/segment
// request through the same-origin mobile-UA proxy.
class ProxyStreamLoader {
  private controller: AbortController | null = null;
  context: any = null;
  stats: any = {
    aborted: false,
    loaded: 0,
    retry: 0,
    total: 0,
    chunkCount: 0,
    bwEstimate: 0,
    loading: { start: 0, first: 0, end: 0 },
    parsing: { start: 0, end: 0 },
    buffering: { start: 0, end: 0 },
  };

  load(context: any, _config: any, callbacks: any) {
    this.context = context;
    const url: string = context.url;
    const started = performance.now();
    this.controller = new AbortController();
    const timer = setTimeout(() => this.controller?.abort(), 45000);

    const makeStats = (loaded: number, aborted: boolean) => {
      const now = performance.now();
      const s = {
        aborted,
        loaded,
        retry: 0,
        total: loaded,
        chunkCount: 1,
        bwEstimate: 0,
        loading: { start: started, first: started, end: now },
        parsing: { start: now, end: now },
        buffering: { start: now, end: now },
      };
      this.stats = s;
      return s;
    };

    // The proxy rewrites playlist URIs to point back at itself; don't wrap
    // those again — just forward the range params (keeps it a single hop).
    const alreadyProxied = /\/api\/stream-proxy(\?|$)/.test(url);
    let target: string;
    if (alreadyProxied) {
      target = url;
      if (
        context.rangeStart !== undefined &&
        context.rangeEnd !== undefined &&
        context.rangeStart !== context.rangeEnd
      ) {
        target += `${url.includes('?') ? '&' : '?'}rs=${context.rangeStart}&re=${context.rangeEnd}`;
      }
    } else {
      target = streamProxyUrl(url, context.rangeStart, context.rangeEnd);
    }

    fetch(target, { signal: this.controller.signal, credentials: 'omit' })
      .then(async (res) => {
        clearTimeout(timer);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const buf = new Uint8Array(await res.arrayBuffer());
        const data =
          context.responseType === 'arraybuffer'
            ? buf.buffer
            : new TextDecoder().decode(buf);
        const stats = makeStats(buf.byteLength, false);
        // CRITICAL: in progressive mode hls.js transmuxes fragment data via the
        // onProgress callback (the built-in loaders emit it once with the full
        // payload right before onSuccess). Without it the fragment is never
        // pushed to the transmuxer and playback silently stalls.
        callbacks.onProgress?.(stats, context, data, null);
        callbacks.onSuccess({ url, data, code: res.status }, stats, context, null);
      })
      .catch((err: any) => {
        clearTimeout(timer);
        // eslint-disable-next-line no-console
        console.log('[ProxyLoader] error', context.type, String(err?.message || err), url.slice(0, 110));
        if (err?.name === 'AbortError') {
          callbacks.onTimeout?.(makeStats(0, true), context, null);
        } else {
          callbacks.onError?.({ code: 0, text: String(err?.message || err) }, context, null, makeStats(0, false));
        }
      });
  }

  abort() {
    this.controller?.abort();
  }

  destroy() {
    this.controller?.abort();
    this.controller = null;
  }
}

export const VideoPlayer: React.FC = () => {
  const {
    activeVideo,
    closeVideoPlayer,
    saveWatchProgress,
    showToast,
    playMedia
  } = useApp();

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedTime, setBufferedTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  
  // Dedicated Modal Sheets (Audio, Subtitles, Quality, Speed, Episodes)
  const [activeSheet, setActiveSheet] = useState<'audio' | 'subtitles' | 'quality' | 'speed' | 'episodes' | null>(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPos, setHoverPos] = useState<number>(0);
  const [isLoadingStream, setIsLoadingStream] = useState(true);
  const [streamError, setStreamError] = useState<string | null>(null);

  // Pure Floating Side Seek Indicators (-10s on Left, +10s on Right)
  const [sideSeek, setSideSeek] = useState<'left' | 'right' | null>(null);
  const sideSeekTimeoutRef = useRef<any>(null);

  // End Credits "Jeneriği Atla" State
  const [showEndSkip, setShowEndSkip] = useState(false);

  // Next Episode Auto Countdown State
  const [showNextPrompt, setShowNextPrompt] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(5);
  const [isCountdownCancelled, setIsCountdownCancelled] = useState(false);
  const countdownIntervalRef = useRef<any>(null);

  // Mobile Touch Gestures (Brightness / Volume on Swipe, Double tap on Mobile Only)
  const [brightness, setBrightness] = useState<number>(1.0);
  const [gestureHUD, setGestureHUD] = useState<{
    side: 'left' | 'right';
    type: 'brightness' | 'volume';
    value: number;
  } | null>(null);

  const touchDataRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    side: 'left' | 'right';
    initialVal: number;
    isMoving: boolean;
  } | null>(null);

  // Touch tracking flag to prevent simulated mouse clicks from conflicting
  const isTouchDeviceRef = useRef<boolean>(false);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });
  const singleTapTimerRef = useRef<any>(null);

  // Dynamic Audio Tracks & Quality Levels & Subtitles
  const [audioTracks, setAudioTracks] = useState<AudioTrackOption[]>([
    { id: 0, name: 'Türkçe Dublaj', lang: 'tr', label: 'Türkçe Dublaj' }
  ]);
  const [selectedAudioTrackId, setSelectedAudioTrackId] = useState<number>(0);

  const [qualityLevels, setQualityLevels] = useState<QualityLevelOption[]>([
    { index: -1, height: 1080, label: 'Otomatik' }
  ]);
  const [selectedQualityIndex, setSelectedQualityIndex] = useState<number>(-1);
  const attemptIndexRef = useRef<number>(0);
  // Monotonic token so a stale async loadStream (while probing) cannot
  // spawn a second Hls instance after a newer one has already started.
  const loadSeqRef = useRef<number>(0);
  // Set when hls.js hit a fatal network error: forces the next loadStream
  // attempt to retry through the mobile-UA proxy (covers blocked hosts
  // whose URL pattern is not recognized by isHlsUrl).
  const triedProxyRef = useRef<boolean>(false);
  // Last known-good playback position: when the player is recreated after an
  // error, playback resumes where the user WAS (never restarts from 0).
  const lastGoodTimeRef = useRef<number>(0);
  // Bounded auto-recreate guard: max 5 recreations per 120s window
  const fatalRetryRef = useRef<{ count: number; last: number }>({ count: 0, last: 0 });
  // Background self-healing retry counter (while the error overlay is shown)
  const bgRetryRef = useRef<number>(0);
  // Background retry timeout ID for cleanup on unmount
  const bgRetryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // In-place recovery attempts before escalating to a full player recreation
  const inPlaceRetryRef = useRef<number>(0);

  // Subtitle Tracks & Active Cues
  const [subtitleTracks, setSubtitleTracks] = useState<SubtitleTrackOption[]>([
    { id: 'off', label: 'Kapalı', type: 'off' }
  ]);
  const [selectedSubtitleId, setSelectedSubtitleId] = useState<string>('off');
  const selectedSubtitleIdRef = useRef<string>('off');
  const [currentSubtitleText, setCurrentSubtitleText] = useState<string>('');
  const vttCuesRef = useRef<VttCue[]>([]);

  // Multi-season keys & drawer season selection
  const availableSeasonKeys = React.useMemo(() => {
    if (!activeVideo?.media?.seasons) return [];
    return Object.keys(activeVideo.media.seasons).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ''), 10) || 0;
      const numB = parseInt(b.replace(/\D/g, ''), 10) || 0;
      return numA - numB;
    });
  }, [activeVideo?.media?.seasons]);

  const [selectedDrawerSeason, setSelectedDrawerSeason] = useState<string>(activeVideo?.seasonKey || 's1');

  useEffect(() => {
    if (activeVideo?.seasonKey) {
      setSelectedDrawerSeason(activeVideo.seasonKey);
    }
  }, [activeVideo?.seasonKey]);

  const drawerSeasonNum = parseInt(selectedDrawerSeason.replace(/\D/g, ''), 10) || 1;
  const drawerEpisodes = (activeVideo?.media?.seasons && activeVideo.media.seasons[selectedDrawerSeason])
    ? activeVideo.media.seasons[selectedDrawerSeason]
    : (activeVideo?.allEpisodes || []);

  // Pure Floating Center HUD
  const [hud, setHud] = useState<{
    icon: React.ElementType;
    text: string;
    subtext?: string;
  } | null>(null);
  const hudTimeoutRef = useRef<any>(null);

  const controlsTimeoutRef = useRef<any>(null);

  const triggerHud = useCallback((icon: React.ElementType, text: string, subtext?: string) => {
    if (hudTimeoutRef.current) clearTimeout(hudTimeoutRef.current);
    setHud({ icon, text, subtext });
    hudTimeoutRef.current = setTimeout(() => {
      setHud(null);
    }, 750);
  }, []);

  const triggerSideSeek = useCallback((direction: 'left' | 'right') => {
    if (sideSeekTimeoutRef.current) clearTimeout(sideSeekTimeoutRef.current);
    setSideSeek(direction);
    sideSeekTimeoutRef.current = setTimeout(() => {
      setSideSeek(null);
    }, 750);
  }, []);

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds) || timeInSeconds < 0) return '00:00';
    const hours = Math.floor(timeInSeconds / 3600);
    const minutes = Math.floor((timeInSeconds % 3600) / 60);
    const seconds = Math.floor(timeInSeconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes < 10 ? '0' : ''}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    }
    return `${minutes < 10 ? '0' : ''}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  // EXACT 3-SECOND AUTO-HIDE FOR CONTROLS (Paused whenever any setting sheet is open)
  const resetControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (activeSheet !== null) {
      return; // Do NOT auto-hide while user is making an audio/quality/speed selection!
    }
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 3000);
  }, [activeSheet]);

  const handleMouseMove = () => {
    if (isTouchDeviceRef.current) return;
    setShowControls(true);
    resetControlsTimeout();
  };

  // Lock body scroll when player is open
  useEffect(() => {
    if (activeVideo) {
      document.body.style.overflow = 'hidden';
      resetControlsTimeout();
    }
    return () => {
      document.body.style.overflow = '';
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    };
  }, [activeVideo, resetControlsTimeout]);

  // Screen Wake Lock API for Mobile
  useEffect(() => {
    let wakeLock: any = null;
    if ('wakeLock' in navigator) {
      (navigator as any).wakeLock.request('screen').then((lock: any) => {
        wakeLock = lock;
      }).catch(() => {});
    }
    return () => {
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, []);

  // Listen to fullscreen changes across browsers
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFs = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isFs);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    const video = videoRef.current;
    const handleWebkitEndFullscreen = () => {
      setIsFullscreen(false);
    };
    if (video) {
      video.addEventListener('webkitendfullscreen', handleWebkitEndFullscreen);
    }

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
      if (video) {
        video.removeEventListener('webkitendfullscreen', handleWebkitEndFullscreen);
      }
    };
  }, []);

  // Seek with Side Display (-10s on Left, +10s on Right)
  const handleSeek = useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const newTime = Math.max(0, Math.min(video.duration || 100, video.currentTime + seconds));
    video.currentTime = newTime;
    setCurrentTime(newTime);
    if (newTime > lastGoodTimeRef.current) lastGoodTimeRef.current = newTime;
    if (seconds > 0) {
      triggerSideSeek('right');
    } else {
      triggerSideSeek('left');
    }
  }, [triggerSideSeek]);

  // VTT Subtitles Loader with resilient direct + local proxy + allorigins fallback
  const loadVttSubtitles = useCallback(async (url: string) => {
    if (!url) {
      vttCuesRef.current = [];
      setCurrentSubtitleText('');
      return;
    }

    const candidates = /^https?:\/\//i.test(url)
      ? [
          streamProxyUrl(url),
          url,
          `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`
        ]
      : [url, `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`];

    let text: string | null = null;
    for (const cand of candidates) {
      try {
        const res = await fetch(cand);
        if (res.ok) {
          text = await res.text();
          break;
        }
      } catch {
        /* try next candidate */
      }
    }

    if (text === null) {
      console.warn('Could not load VTT subtitles:', url);
      vttCuesRef.current = [];
      return;
    }

    const cues = parseWebVtt(text);
    vttCuesRef.current = cues;
    const v = videoRef.current;
    if (v) {
      const t = v.currentTime;
      const match = cues.find((c) => t >= c.start && t <= c.end);
      setCurrentSubtitleText(match ? match.text : '');
    }
  }, []);

  // Robust Stream Loader with Full Audio, Multi-Server Backup & Anti-Stall
  const loadStream = useCallback(async () => {
    if (!activeVideo) return;

    const video = videoRef.current;
    if (!video) return;

    // CRITICAL: Reset proxy flag on every loadStream call so each new video
    // (including non-HLS direct MP4s) correctly probes direct access first
    // before falling back to the mobile-UA proxy. Without this, a previous
    // HLS failure permanently marks ALL subsequent streams as "try proxy only".
    triedProxyRef.current = false;
    attemptIndexRef.current = 0;
    inPlaceRetryRef.current = 0;

    const seq = ++loadSeqRef.current;

    // Resume position: where the user WAS (lastGoodTime survives error-triggered
    // recreations); falls back to saved progress (watch history) on a fresh start.
    const resumeTime =
      lastGoodTimeRef.current > 3 ? lastGoodTimeRef.current : activeVideo.initialTime || 0;

    setIsLoadingStream(true);
    setStreamError(null);
    setShowEndSkip(false);
    setShowNextPrompt(false);
    setIsCountdownCancelled(false);
    setCountdownSeconds(5);
    setActiveSheet(null);

    // Build Candidate Stream URLs list (Primary -> Backup Servers -> Sources)
    const candidateUrls: string[] = [];
    if (activeVideo.videoUrl) candidateUrls.push(activeVideo.videoUrl);
    if (activeVideo.backupUrls && Array.isArray(activeVideo.backupUrls)) {
      activeVideo.backupUrls.forEach((u) => {
        if (u && !candidateUrls.includes(u)) candidateUrls.push(u);
      });
    }
    if (activeVideo.servers && Array.isArray(activeVideo.servers)) {
      activeVideo.servers.forEach((s: any) => {
        if (s.url && !candidateUrls.includes(s.url)) candidateUrls.push(s.url);
      });
    }
    if (activeVideo.sources && Array.isArray(activeVideo.sources)) {
      activeVideo.sources.forEach((s: any) => {
        if (s.url && !candidateUrls.includes(s.url)) candidateUrls.push(s.url);
      });
    }

    let currentStreamUrl = candidateUrls[attemptIndexRef.current] || activeVideo.videoUrl;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    video.onerror = null;

    // ── UA-gate routing ───────────────────────────────────────────────────
    // The stream hosts 404 DESKTOP browsers and only serve MOBILE User-Agents,
    // and a page cannot spoof its own UA. So EVERY HLS playlist/segment goes
    // through the same-origin /api/stream-proxy endpoint (mobile UA on the
    // server) — phone and PC then behave identically, with zero direct CDN
    // requests (no CORS failures, no UA blocks). Direct MP4 files are NOT
    // pre-probed (a full-file fetch would be huge): the direct branch below
    // has its own error -> proxy retry.
    const looksHls = isHlsUrl(currentStreamUrl) || triedProxyRef.current;
    let directReachable = true;
    let proxyReachable = false;
    if (looksHls) {
      if (isHlsUrl(currentStreamUrl)) {
        // Real HLS: always prefer the proxy. Walk the candidate servers and
        // pick the first one the proxy can actually reach.
        let picked = false;
        for (let i = 0; i < candidateUrls.length; i++) {
          const u = candidateUrls[i];
          if (await probeProxyAccess(u)) {
            attemptIndexRef.current = i;
            picked = true;
            break;
          }
          if (seq !== loadSeqRef.current) return; // a newer loadStream started
        }
        if (picked) {
          directReachable = false;
          proxyReachable = true;
          currentStreamUrl = candidateUrls[attemptIndexRef.current] || currentStreamUrl;
        } else {
          // The proxy is down (or the CDN is unreachable from the server).
          // Last resort: try direct access — this keeps mobile browsers and
          // CORS-friendly hosts working even when the proxy has a problem.
          directReachable = await probeDirectAccess(currentStreamUrl);
          proxyReachable = false;
          if (seq !== loadSeqRef.current) return; // a newer loadStream started
        }
      } else {
        // MP4 retry after a previous failure: direct first (a proxied
        // full-movie MP4 would hit serverless duration limits), else proxy.
        directReachable = await probeDirectAccess(currentStreamUrl);
        if (!directReachable) {
          proxyReachable = await probeProxyAccess(currentStreamUrl);
        }
        if (seq !== loadSeqRef.current) return; // a newer loadStream started
      }

      if (!directReachable && !proxyReachable) {
        // Neither direct nor proxy access works for any candidate URL.
        setStreamError('Video akışı yüklenirken bir bağlantı hatası oluştu.');
        setIsLoadingStream(false);
        scheduleBackgroundRetry();
        return;
      }
    }
    const useProxy = looksHls && !directReachable && proxyReachable;

    if (Hls.isSupported()) {
      const hlsConfig: any = {
        // Dev aid: ?hlsdebug=1 in URL enables verbose hls.js console logging
        debug: new URLSearchParams(window.location.search).has('hlsdebug'),
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 60,
        maxBufferLength: 60,
        maxMaxBufferLength: 120,
        maxBufferSize: 150 * 1000 * 1000,
        maxBufferHole: 0.3,
        highBufferWatchdogPeriod: 1,
        nudgeOffset: 0.2,
        nudgeMaxRetry: 10,
        maxFragLookUpTolerance: 0.25,
        progressive: true,
        startLevel: -1,
        autoStartLoad: true,
        // Start buffering AT the resume position (not at 0) — this is what makes
        // error-recovery and mid-movie restarts instant instead of slow.
        startPosition: resumeTime,
        // Generous timeouts: proxy round-trips can be slow on flaky networks
        fragLoadingTimeOut: 30000,
        fragLoadingMaxRetry: 10,
        levelLoadingTimeOut: 30000,
        levelLoadingMaxRetry: 6,
        xhrSetup: (xhr: XMLHttpRequest) => {
          xhr.withCredentials = false;
        },
      };
      if (useProxy) {
        // Route playlists AND segments through the mobile-UA proxy
        hlsConfig.pLoader = ProxyStreamLoader;
        hlsConfig.fLoader = ProxyStreamLoader;
      }
      const hls = new Hls(hlsConfig);

      hlsRef.current = hls;

      // Bounded auto-recovery: recreate the hls.js player AT THE USER'S CURRENT
      // POSITION (max 3 times per 30s window; after that show the error overlay).
      // NOTE: never reset the video element src here — that restarts playback at 0:00.
      const autoRecreateAfterFatal = () => {
        const now = Date.now();
        if (now - fatalRetryRef.current.last > 120000) {
          fatalRetryRef.current.count = 0;
        }
        fatalRetryRef.current.count += 1;
        fatalRetryRef.current.last = now;

        hls.destroy();
        hlsRef.current = null;
        // destroy() detaches the media source and the element resets to 0:00;
        // the recreated instance re-seeks to the resume position in MANIFEST_PARSED.
        if (lastGoodTimeRef.current > 3) {
          video.currentTime = lastGoodTimeRef.current;
        }

        if (fatalRetryRef.current.count > 5) {
          setStreamError('Video akışı yüklenirken bir bağlantı hatası oluştu.');
          setIsLoadingStream(false);
          scheduleBackgroundRetry();
          return;
        }
        setIsLoadingStream(true);
        setStreamError(null);
        setTimeout(() => {
          loadStream();
        }, 400);
      };

      hls.loadSource(currentStreamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        setIsLoadingStream(false);
        setStreamError(null);

        // 1. Process Video Quality Levels
        if (data.levels && data.levels.length > 0) {
          const autoLevel: QualityLevelOption = { index: -1, height: 1080, label: 'Otomatik' };
          const mappedLevels: QualityLevelOption[] = data.levels.map((level, idx) => {
            const height = level.height || 720;
            let label = `${height}p`;
            if (height >= 1080) label = '1080p Full HD';
            else if (height >= 720) label = '720p HD';
            else if (height >= 480) label = '480p SD';
            else if (height >= 360) label = '360p';
            else if (height >= 240) label = '240p';

            return {
              index: idx,
              height: height,
              label: label,
              bitrate: level.bitrate
            };
          });

          // Sort unique heights descending
          const uniqueSorted: QualityLevelOption[] = [];
          mappedLevels.sort((a, b) => b.height - a.height).forEach((lvl) => {
            if (!uniqueSorted.some((u) => u.height === lvl.height)) {
              uniqueSorted.push(lvl);
            }
          });

          setQualityLevels([autoLevel, ...uniqueSorted]);
        } else {
          setQualityLevels([
            { index: -1, height: 1080, label: 'Otomatik' },
            { index: 0, height: 1080, label: '1080p Full HD' }
          ]);
        }

        // 2. Process Audio Tracks (Strictly real tracks only)
        if (hls.audioTracks && hls.audioTracks.length > 0) {
          const formattedTracks: AudioTrackOption[] = hls.audioTracks.map((track) => ({
            id: track.id,
            name: track.name,
            lang: track.lang || '',
            label: getAudioTrackLabel(track.name, track.lang || '')
          }));

          setAudioTracks(formattedTracks);
          const trTrack = formattedTracks.find((t) => t.label.includes('Türkçe'));
          if (trTrack) {
            hls.audioTrack = trTrack.id;
            setSelectedAudioTrackId(trTrack.id);
          } else {
            setSelectedAudioTrackId(hls.audioTrack);
          }
        } else {
          setAudioTracks([
            { id: 0, name: 'Türkçe', lang: 'tr', label: 'Türkçe Dublaj' }
          ]);
        }

        // 3. Process Subtitle Tracks (Strictly real available sources from media/JSON + HLS)
        const parsedSubtitles: SubtitleTrackOption[] = [
          { id: 'off', label: 'Kapalı', type: 'off' }
        ];

        // Process `subtitles` array from GitHub JSON (e.g. Supergirl, etc.)
        const rawSubtitles = activeVideo.subtitles || activeVideo.media.subtitles || [];
        rawSubtitles.forEach((subItem) => {
          if (!subItem.url) return;
          const k = (subItem.key || '').toLowerCase();
          const lbl = (subItem.label || '').toLowerCase();
          let type: SubtitleTrackOption['type'] = 'full';
          let sublabel = '';

          if (k.includes('forced') || lbl.includes('zorunlu') || lbl.includes('tabela') || lbl.includes('sign')) {
            type = 'forced';
            sublabel = 'Yalnızca mesaj, tabela ve yabancı kısımlar';
          } else if (k.includes('sdh') || k.includes('cc') || lbl.includes('sdh') || lbl.includes('cc') || lbl.includes('açıklama')) {
            type = 'cc';
            sublabel = 'Ses & efekt açıklamalı';
          } else if (k === 'en' || lbl.includes('ingilizce') || lbl.includes('english')) {
            type = 'en';
            sublabel = 'Orijinal Diyaloglar';
          } else {
            type = 'full';
            sublabel = 'Tam Altyazı';
          }

          if (!parsedSubtitles.some((s) => s.url === subItem.url || s.id === subItem.key)) {
            parsedSubtitles.push({
              id: subItem.key || `sub_${parsedSubtitles.length}`,
              label: subItem.label || (type === 'forced' ? 'Türkçe Zorunlu' : 'Türkçe'),
              sublabel: sublabel,
              type: type,
              url: subItem.url
            });
          }
        });

        // Also check explicit string fields if not already in subtitles array
        if (activeVideo.subtitleForcedUrl && !parsedSubtitles.some((s) => s.url === activeVideo.subtitleForcedUrl)) {
          parsedSubtitles.push({
            id: 'tr_forced',
            label: 'Türkçe (Zorunlu / Tabela)',
            sublabel: 'Yalnızca mesaj, tabela ve yabancı kısımlar',
            type: 'forced',
            url: activeVideo.subtitleForcedUrl
          });
        }

        if (activeVideo.subtitleTrUrl && !parsedSubtitles.some((s) => s.url === activeVideo.subtitleTrUrl)) {
          parsedSubtitles.push({
            id: 'tr_full',
            label: 'Türkçe',
            sublabel: 'Tam Altyazı',
            type: 'full',
            url: activeVideo.subtitleTrUrl
          });
        }

        if (activeVideo.subtitleEnUrl && !parsedSubtitles.some((s) => s.url === activeVideo.subtitleEnUrl)) {
          parsedSubtitles.push({
            id: 'en',
            label: 'İngilizce (English)',
            sublabel: 'Orijinal Diyaloglar',
            type: 'en',
            url: activeVideo.subtitleEnUrl
          });
        }

        if (activeVideo.subtitleCcUrl && !parsedSubtitles.some((s) => s.url === activeVideo.subtitleCcUrl)) {
          parsedSubtitles.push({
            id: 'tr_cc',
            label: 'Açıklamalı / CC (İşitme Engelliler)',
            sublabel: 'Ses & ortam efekt açıklamalı',
            type: 'cc',
            url: activeVideo.subtitleCcUrl
          });
        }

        // HLS Embedded Subtitle Tracks
        if (hls.subtitleTracks && hls.subtitleTracks.length > 0) {
          hls.subtitleTracks.forEach((track, idx) => {
            const trackName = (track.name || '').toLowerCase();
            const trackLang = (track.lang || '').toLowerCase();
            let label = track.name || `Altyazı ${idx + 1}`;
            let sublabel = '';
            let type: SubtitleTrackOption['type'] = 'full';

            if (trackName.includes('forced') || trackName.includes('tabela') || trackName.includes('sign')) {
              label = 'Türkçe (Zorunlu / Tabela)';
              sublabel = 'Yalnızca mesaj, tabela ve yabancı kısımlar';
              type = 'forced';
            } else if (trackLang.includes('tr') || trackName.includes('turk')) {
              label = 'Türkçe';
              sublabel = 'Tam Altyazı';
              type = 'full';
            } else if (trackLang.includes('en') || trackName.includes('eng')) {
              label = 'İngilizce';
              sublabel = 'Orijinal Diyaloglar';
              type = 'en';
            }

            const trackId = `hls_${idx}`;
            if (!parsedSubtitles.some((s) => s.label === label)) {
              parsedSubtitles.push({
                id: trackId,
                label: label,
                sublabel: sublabel,
                type: type,
                hlsTrackId: idx
              });
            }
          });
        }

        setSubtitleTracks(parsedSubtitles);

        // Auto activate Turkish forced or Turkish subtitle if available
        const defaultForced = parsedSubtitles.find((s) => s.type === 'forced' || s.id.includes('forced'));
        const defaultTr = parsedSubtitles.find((s) => s.type === 'full' || s.id === 'tr' || s.label.includes('Türkçe'));

        if (defaultForced) {
          selectedSubtitleIdRef.current = defaultForced.id;
          setSelectedSubtitleId(defaultForced.id);
          if (defaultForced.url) {
            loadVttSubtitles(defaultForced.url);
          }
        } else if (defaultTr) {
          selectedSubtitleIdRef.current = defaultTr.id;
          setSelectedSubtitleId(defaultTr.id);
          if (defaultTr.url) {
            loadVttSubtitles(defaultTr.url);
          }
        } else {
          selectedSubtitleIdRef.current = 'off';
          setSelectedSubtitleId('off');
          vttCuesRef.current = [];
          setCurrentSubtitleText('');
        }

        if (resumeTime > 5) {
          video.currentTime = resumeTime;
        }

        video.play().then(() => {
          setIsPlaying(true);
          // On mobile devices, automatically enter landscape fullscreen
          const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;
          if (isMobile) {
            const container = containerRef.current;
            if (container && container.requestFullscreen) {
              container.requestFullscreen().then(() => {
                setIsFullscreen(true);
                if (window.screen?.orientation && (window.screen.orientation as any).lock) {
                  (window.screen.orientation as any).lock('landscape').catch(() => {});
                }
              }).catch(() => {});
            } else if (video && (video as any).webkitEnterFullscreen) {
              try {
                (video as any).webkitEnterFullscreen();
                setIsFullscreen(true);
              } catch {}
            }
          }
        }).catch(() => {
          setIsPlaying(false);
        });
      });

      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_event, data) => {
        if (data.audioTracks && data.audioTracks.length > 0) {
          const formattedTracks: AudioTrackOption[] = data.audioTracks.map((track) => ({
            id: track.id,
            name: track.name,
            lang: track.lang || '',
            label: getAudioTrackLabel(track.name, track.lang || '')
          }));
          setAudioTracks(formattedTracks);
        }
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        // Buffer stall & hole auto-recovery (Nudge forward + reload segment)
        if (
          data.details === Hls.ErrorDetails.BUFFER_STALLED_ERROR ||
          data.details === Hls.ErrorDetails.BUFFER_SEEK_OVER_HOLE ||
          data.details === Hls.ErrorDetails.BUFFER_NUDGE_ON_STALL
        ) {
          if (video && !video.paused) {
            video.currentTime = video.currentTime + 0.15;
          }
          hls.startLoad();
          return;
        }

        // In-place recovery: keep the media source attached (no black
        // flash, no 0:00 progress jump) and restart fragment scheduling at
        // the user's position. Only escalate to a full recreation if the
        // in-place attempts keep failing.
        const inPlaceRecover = () => {
          const pos = Math.max(
            lastGoodTimeRef.current > 3 ? lastGoodTimeRef.current : 0,
            resumeTime
          );
          if (inPlaceRetryRef.current < 2) {
            inPlaceRetryRef.current += 1;
            setIsLoadingStream(true);
            setStreamError(null);
            hls.startLoad(pos);
            return;
          }
          inPlaceRetryRef.current = 0;
          autoRecreateAfterFatal();
        };

        // Silent Multi-Server Failover on fatal / 404 network error
        if (data.fatal) {
          if (attemptIndexRef.current < candidateUrls.length - 1) {
            attemptIndexRef.current++;
            hls.destroy();
            hlsRef.current = null;
            setTimeout(() => {
              loadStream();
            }, 50);
            return;
          }

          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              if (!triedProxyRef.current) {
                // The host may be gating desktop User-Agents (or the URL
                // pattern was not recognized as HLS) — retry once through
                // the mobile-UA proxy endpoint.
                triedProxyRef.current = true;
                hls.destroy();
                hlsRef.current = null;
                setTimeout(() => {
                  loadStream();
                }, 50);
              } else {
                inPlaceRecover();
              }
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              inPlaceRecover();
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl') || video.canPlayType('application/x-mpegURL')) {
      // Native HLS (Safari/iOS): the proxy rewrites the playlists, so
      // routing through it keeps the mobile UA on every request too.
      video.src = /^https?:\/\//i.test(currentStreamUrl)
        ? streamProxyUrl(currentStreamUrl)
        : currentStreamUrl;
      video.addEventListener('loadedmetadata', () => {
        setIsLoadingStream(false);
        setStreamError(null);
        if (activeVideo.initialTime && activeVideo.initialTime > 5) {
          video.currentTime = activeVideo.initialTime;
        }
        video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }, { once: true });
    } else {
      // Direct High-Speed Video Stream (imagebin, imagescdns, seeshare, imgmania, mp4...)
      let mp4ViaProxy = false;
      const directUrl = currentStreamUrl;
      video.src = directUrl;
      video.preload = 'auto';

      // Process Subtitles for direct stream
      const parsedSubtitles: SubtitleTrackOption[] = [
        { id: 'off', label: 'Kapalı', type: 'off' }
      ];
      const rawSubtitles = activeVideo.subtitles || activeVideo.media.subtitles || [];
      rawSubtitles.forEach((subItem) => {
        if (!subItem.url) return;
        const k = (subItem.key || '').toLowerCase();
        const lbl = (subItem.label || '').toLowerCase();
        let type: SubtitleTrackOption['type'] = 'full';
        let sublabel = '';
        if (k.includes('forced') || lbl.includes('zorunlu') || lbl.includes('tabela')) {
          type = 'forced';
          sublabel = 'Yalnızca mesaj, tabela ve yabancı kısımlar';
        } else if (k.includes('sdh') || k.includes('cc')) {
          type = 'cc';
          sublabel = 'Ses & efekt açıklamalı';
        } else if (k === 'en') {
          type = 'en';
          sublabel = 'Orijinal Diyaloglar';
        } else {
          type = 'full';
          sublabel = 'Tam Altyazı';
        }
        if (!parsedSubtitles.some((s) => s.url === subItem.url)) {
          parsedSubtitles.push({
            id: subItem.key || `sub_${parsedSubtitles.length}`,
            label: subItem.label || 'Türkçe',
            sublabel: sublabel,
            type: type,
            url: subItem.url
          });
        }
      });

      if (activeVideo.subtitleForcedUrl && !parsedSubtitles.some((s) => s.url === activeVideo.subtitleForcedUrl)) {
        parsedSubtitles.push({
          id: 'tr_forced',
          label: 'Türkçe (Zorunlu / Tabela)',
          sublabel: 'Yalnızca mesaj, tabela ve yabancı kısımlar',
          type: 'forced',
          url: activeVideo.subtitleForcedUrl
        });
      }

      if (activeVideo.subtitleTrUrl && !parsedSubtitles.some((s) => s.url === activeVideo.subtitleTrUrl)) {
        parsedSubtitles.push({
          id: 'tr_full',
          label: 'Türkçe',
          sublabel: 'Tam Altyazı',
          type: 'full',
          url: activeVideo.subtitleTrUrl
        });
      }

      setSubtitleTracks(parsedSubtitles);
      setAudioTracks([{ id: 0, name: 'Türkçe', lang: 'tr', label: 'Türkçe Dublaj' }]);
      setQualityLevels([{ index: -1, height: 1080, label: 'Otomatik' }]);

      const defaultForced = parsedSubtitles.find((s) => s.type === 'forced');
      const defaultTr = parsedSubtitles.find((s) => s.type === 'full');
      if (defaultForced && defaultForced.url) {
        selectedSubtitleIdRef.current = defaultForced.id;
        setSelectedSubtitleId(defaultForced.id);
        loadVttSubtitles(defaultForced.url);
      } else if (defaultTr && defaultTr.url) {
        selectedSubtitleIdRef.current = defaultTr.id;
        setSelectedSubtitleId(defaultTr.id);
        loadVttSubtitles(defaultTr.url);
      }

      const armCanPlay = () => {
        const onCanPlay = () => {
          setIsLoadingStream(false);
          setStreamError(null);
          if (activeVideo.initialTime && activeVideo.initialTime > 5) {
            video.currentTime = activeVideo.initialTime;
          }
          const playPromise = video.play();
          if (playPromise !== undefined) {
            playPromise.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
          }
        };
        video.addEventListener('canplay', onCanPlay, { once: true });
      };

      // Track MP4 attempt index for multi-server fallback (parallels HLS path)
      let mp4AttemptIndex = attemptIndexRef.current;

      const onMp4Error = () => {
        // Multi-server fallback for direct MP4 streams:
        // 1. First failure → try proxy (same origin, no CORS issues)
        // 2. Proxy failure → try next candidate URL from backup list
        // 3. All candidates exhausted → show error
        if (!mp4ViaProxy) {
          // First failure: try mobile-UA proxy
          mp4ViaProxy = true;
          video.src = streamProxyUrl(directUrl);
          armCanPlay();
          video.load();
        } else if (mp4AttemptIndex < candidateUrls.length - 1) {
          // Proxy failed, try next backup URL from candidate list
          mp4AttemptIndex++;
          attemptIndexRef.current = mp4AttemptIndex;
          const nextUrl = candidateUrls[mp4AttemptIndex];
          video.src = nextUrl;
          armCanPlay();
          video.load();
        } else {
          // All candidates exhausted
          setStreamError('Video akışı yüklenirken bir bağlantı hatası oluştu.');
          setIsLoadingStream(false);
        }
      };
      video.onerror = onMp4Error;

      armCanPlay();
      video.load();
    }
  }, [activeVideo, loadVttSubtitles]);

  // Self-healing: while the error overlay is visible, keep trying in the
  // background (5s, 8s, 13s, 21s... up to 60s, max 8 tries). When the network
  // recovers the stream resumes at the user's position WITHOUT any action.
  const scheduleBackgroundRetry = () => {
    bgRetryRef.current += 1;
    if (bgRetryRef.current > 8) return;
    const delay = Math.min(60000, 5000 * Math.pow(1.6, bgRetryRef.current - 1));
    if (bgRetryTimeoutRef.current) {
      clearTimeout(bgRetryTimeoutRef.current);
    }
    bgRetryTimeoutRef.current = setTimeout(() => {
      // Only retry if the player is still open AND still not playing
      if (!activeVideo || hlsRef.current) return;
      loadStream();
    }, delay);
  };

  useEffect(() => {
    attemptIndexRef.current = 0;
    triedProxyRef.current = false;
    inPlaceRetryRef.current = 0;
    loadStream();
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
      if (bgRetryTimeoutRef.current) {
        clearTimeout(bgRetryTimeoutRef.current);
      }
    };
  }, [loadStream]);

  // Subtitle Track Switcher
  const handleSubtitleChange = (subId: string) => {
    selectedSubtitleIdRef.current = subId;
    setSelectedSubtitleId(subId);
    setActiveSheet(null);
    resetControlsTimeout();

    const track = subtitleTracks.find((s) => s.id === subId);
    if (!track || subId === 'off') {
      vttCuesRef.current = [];
      setCurrentSubtitleText('');
      if (hlsRef.current) {
        hlsRef.current.subtitleTrack = -1;
      }
      showToast('Altyazı: Kapalı', 'info');
      triggerHud(Subtitles, 'Altyazı: Kapalı');
      return;
    }

    if (track.url) {
      if (hlsRef.current) {
        hlsRef.current.subtitleTrack = -1;
      }
      loadVttSubtitles(track.url);
      showToast(`Altyazı: ${track.label}`, 'info');
      triggerHud(Subtitles, track.label);
    } else if (track.hlsTrackId !== undefined) {
      vttCuesRef.current = [];
      setCurrentSubtitleText('');
      if (hlsRef.current) {
        hlsRef.current.subtitleTrack = track.hlsTrackId;
      }
      showToast(`Altyazı: ${track.label}`, 'info');
      triggerHud(Subtitles, track.label);
    }
  };

  // Audio Track Switcher
  const handleAudioTrackChange = (trackId: number) => {
    if (hlsRef.current) {
      hlsRef.current.audioTrack = trackId;
    }
    setSelectedAudioTrackId(trackId);
    setActiveSheet(null);

    const video = videoRef.current;
    if (video && !video.paused) {
      video.play().catch(() => {});
    }

    const track = audioTracks.find((t) => t.id === trackId);
    const label = track ? track.label : 'Ses Değiştirildi';
    showToast(`Ses Dili: ${label}`, 'info');
    triggerHud(Languages, label);
    resetControlsTimeout();
  };

  // Video Quality Switcher
  const handleQualityChange = (levelIndex: number) => {
    if (hlsRef.current) {
      hlsRef.current.nextLevel = levelIndex;
      hlsRef.current.loadLevel = levelIndex;
    }

    setSelectedQualityIndex(levelIndex);
    setActiveSheet(null);

    const video = videoRef.current;
    if (video && !video.paused) {
      video.play().catch(() => {});
    }

    if (levelIndex === -1) {
      showToast('Video Kalitesi: Otomatik (Kesintisiz)', 'info');
      triggerHud(Sliders, 'Kalite: Otomatik');
    } else {
      const level = qualityLevels.find((l) => l.index === levelIndex);
      const label = level ? level.label : 'Kalite Değiştirildi';
      showToast(`Video Kalitesi: ${label} (Kesintisiz)`, 'info');
      triggerHud(Sliders, `Kalite: ${label}`);
    }
    resetControlsTimeout();
  };

  // Save watch progress
  useEffect(() => {
    if (!activeVideo || currentTime <= 0 || duration <= 0) return;

    const interval = setInterval(() => {
      const historyKey = activeVideo.isSeries
        ? `${activeVideo.media.tmdb_id}_s${activeVideo.seasonNumber}_${activeVideo.episodeNumber}`
        : `${activeVideo.media.tmdb_id}_movie`;

      const progressPercent = Math.min(100, Math.round((currentTime / duration) * 100));

      saveWatchProgress({
        id: historyKey,
        mediaId: activeVideo.media.tmdb_id,
        title: activeVideo.media.title,
        poster_path: activeVideo.media.poster_path,
        backdrop_path: activeVideo.media.backdrop_path,
        timestamp: Math.round(currentTime),
        duration: Math.round(duration),
        progress: progressPercent,
        mediaType: activeVideo.media.media_type,
        seasonNumber: activeVideo.seasonNumber,
        episodeNumber: activeVideo.episodeNumber,
        episodeTitle: activeVideo.episodeTitle,
        videoUrl: activeVideo.videoUrl
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [activeVideo, currentTime, duration, saveWatchProgress]);

  // Next Episode Launcher
  const playNextEpisode = useCallback(() => {
    if (!activeVideo?.isSeries || !activeVideo.allEpisodes) return;
    const currentSeasonKey = activeVideo.seasonKey || `s${activeVideo.seasonNumber || 1}`;
    const nextNum = (activeVideo.episodeNumber || 1) + 1;
    const nextEp = activeVideo.allEpisodes.find((ep) => ep.episode === nextNum);

    if (nextEp) {
      setShowNextPrompt(false);
      setShowEndSkip(false);
      setIsCountdownCancelled(false);
      playMedia(activeVideo.media, currentSeasonKey, nextNum);
    } else {
      // Check if next season exists (e.g. Season 1 finished, Season 2 is available)
      const currentSeasonNum = activeVideo.seasonNumber || 1;
      const nextSeasonKey = `s${currentSeasonNum + 1}`;
      if (activeVideo.media.seasons && activeVideo.media.seasons[nextSeasonKey] && activeVideo.media.seasons[nextSeasonKey].length > 0) {
        setShowNextPrompt(false);
        setShowEndSkip(false);
        setIsCountdownCancelled(false);
        showToast(`${currentSeasonNum + 1}. Sezon 1. Bölüm Başlatılıyor! 🎉`, 'success');
        playMedia(activeVideo.media, nextSeasonKey, 1);
      } else {
        showToast('Tüm bölümler tamamlandı! 🎉', 'success');
        closeVideoPlayer();
      }
    }
  }, [activeVideo, playMedia, showToast, closeVideoPlayer]);

  // "Sondaki Jeneriği Atla"
  const handleSkipEndCredits = useCallback(() => {
    if (activeVideo?.isSeries) {
      playNextEpisode();
    } else {
      const video = videoRef.current;
      if (video && duration > 0) {
        video.currentTime = duration - 1;
      }
      setShowEndSkip(false);
      showToast('Jenerik atlandı!', 'info');
    }
  }, [activeVideo, playNextEpisode, duration, showToast]);

  // Video Time Update & End Credits Trigger
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;

    const time = video.currentTime;
    setCurrentTime(time);
    if (time > 0) lastGoodTimeRef.current = time;

    if (video.buffered.length > 0) {
      const bufferedEnd = video.buffered.end(video.buffered.length - 1);
      setBufferedTime(bufferedEnd);
    }

    // Update Subtitle Cues if any active VTT track
    if (vttCuesRef.current.length > 0 && selectedSubtitleIdRef.current !== 'off') {
      const activeCue = vttCuesRef.current.find((c) => time >= c.start && time <= c.end);
      setCurrentSubtitleText(activeCue ? activeCue.text : '');
    } else if (currentSubtitleText) {
      setCurrentSubtitleText('');
    }

    const dur = video.duration || duration;
    const remaining = dur - time;

    // SONDAKİ JENERİĞİ ATLA: Shows only during the end credits (last 45 seconds)
    if (dur > 60 && remaining > 2 && remaining <= 45) {
      if (!showEndSkip) setShowEndSkip(true);
    } else {
      if (showEndSkip) setShowEndSkip(false);
    }

    // Auto-Countdown for Next Episode in Series
    if (activeVideo?.isSeries && activeVideo.allEpisodes && activeVideo.allEpisodes.length > 1) {
      const hasNext = (activeVideo.episodeNumber || 1) < activeVideo.allEpisodes.length;

      if (hasNext && remaining > 0 && remaining <= 25 && !showNextPrompt && !isCountdownCancelled) {
        setShowNextPrompt(true);
        setCountdownSeconds(5);

        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = setInterval(() => {
          setCountdownSeconds((prev) => {
            if (prev <= 1) {
              clearInterval(countdownIntervalRef.current);
              playNextEpisode();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (video) {
      setDuration(video.duration);
      setIsLoadingStream(false);
      setStreamError(null);
    }
  };

  // High performance subtitle cue tracker (120 FPS continuous check)
  useEffect(() => {
    let animFrameId: number;

    const checkSubtitleCue = () => {
      const video = videoRef.current;
      if (video && !video.paused && vttCuesRef.current.length > 0 && selectedSubtitleIdRef.current !== 'off') {
        const time = video.currentTime;
        const activeCue = vttCuesRef.current.find((c) => time >= c.start && time <= c.end);
        const newText = activeCue ? activeCue.text : '';
        setCurrentSubtitleText((prev) => (prev !== newText ? newText : prev));
      }
      animFrameId = requestAnimationFrame(checkSubtitleCue);
    };

    animFrameId = requestAnimationFrame(checkSubtitleCue);
    return () => cancelAnimationFrame(animFrameId);
  }, []);

  // Toggle Play / Pause
  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().then(() => {
        setIsPlaying(true);
      }).catch(() => {});
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, []);

  // Jump to percentage
  const handleJumpToPercent = useCallback((percent: number) => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    const target = (percent / 10) * video.duration;
    video.currentTime = target;
    setCurrentTime(target);
    if (target > lastGoodTimeRef.current) lastGoodTimeRef.current = target;
    triggerHud(Gauge, `%${percent * 10}`, formatTime(target));
  }, [triggerHud]);

  // Volume
  const handleVolumeChange = useCallback((newVol: number) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = Math.max(0, Math.min(1, Math.round(newVol * 100) / 100));
    video.volume = clamped;
    video.muted = clamped === 0;
    setVolume(clamped);
    setIsMuted(clamped === 0);
    triggerHud(clamped === 0 ? VolumeX : Volume2, `Ses: %${Math.round(clamped * 100)}`);
  }, [triggerHud]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted || video.volume === 0) {
      video.muted = false;
      const targetVol = volume > 0 ? volume : 0.7;
      video.volume = targetVol;
      setVolume(targetVol);
      setIsMuted(false);
      triggerHud(Volume2, `Ses: %${Math.round(targetVol * 100)}`);
    } else {
      video.muted = true;
      setIsMuted(true);
      triggerHud(VolumeX, 'Sessiz');
    }
  }, [volume, triggerHud]);

  // Playback Rate
  const handleSpeedChange = useCallback((speed: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = speed;
    setPlaybackRate(speed);
    setActiveSheet(null);
    triggerHud(Gauge, `Hız: ${speed}x`);
    resetControlsTimeout();
  }, [triggerHud, resetControlsTimeout]);

  // Cross-Browser Fullscreen Engine with Mobile iOS & Android Landscape Auto-Rotation
  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container) return;

    try {
      const isCurrentlyFs = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );

      if (!isCurrentlyFs) {
        // Enter Fullscreen
        if (container.requestFullscreen) {
          await container.requestFullscreen();
        } else if ((container as any).webkitRequestFullscreen) {
          await (container as any).webkitRequestFullscreen();
        } else if ((container as any).mozRequestFullScreen) {
          await (container as any).mozRequestFullScreen();
        } else if ((container as any).msRequestFullscreen) {
          await (container as any).msRequestFullscreen();
        } else if (video && (video as any).webkitEnterFullscreen) {
          (video as any).webkitEnterFullscreen();
          setIsFullscreen(true);
          return;
        }

        setIsFullscreen(true);

        try {
          if (window.screen && window.screen.orientation && (window.screen.orientation as any).lock) {
            await (window.screen.orientation as any).lock('landscape').catch(() => {});
          }
        } catch {}
      } else {
        // Exit Fullscreen
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).mozCancelFullScreen) {
          await (document as any).mozCancelFullScreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }

        setIsFullscreen(false);

        try {
          if (window.screen && window.screen.orientation && window.screen.orientation.unlock) {
            window.screen.orientation.unlock();
          }
        } catch {}
      }
    } catch (err) {
      console.warn('Fullscreen request failed:', err);
      if (video && (video as any).webkitEnterFullscreen) {
        try {
          (video as any).webkitEnterFullscreen();
          setIsFullscreen(true);
        } catch (iosErr) {
          console.warn('iOS Fullscreen failed:', iosErr);
        }
      }
    }
  }, []);

  // Picture in Picture
  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch (err) {
      console.warn('PiP not supported:', err);
    }
  }, []);

  // ==========================================
  // MOBILE TOUCH HANDLING:
  // 1. Single Tap:
  //    - If controls are OPEN -> IMMEDIATELY CLOSE THEM!
  //    - If controls are CLOSED -> OPEN THEM + START 3-SEC AUTO-HIDE!
  // 2. Double Tap -> Seek -10s on left, +10s on right
  // 3. Vertical Swipe -> Brightness (left) or Volume (right)
  // ==========================================
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    isTouchDeviceRef.current = true;
    if (e.touches.length !== 1) return;

    // Never intercept touches originating on buttons, sliders, or settings sheets
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, input, select, textarea, .player-controls, .settings-sheet, .episode-drawer')) {
      return;
    }

    const touch = e.touches[0];
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const isLeft = x < rect.width / 2;

    const video = videoRef.current;
    const currentVol = video ? (video.muted ? 0 : video.volume) : volume;

    touchDataRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
      side: isLeft ? 'left' : 'right',
      initialVal: isLeft ? brightness : currentVol,
      isMoving: false
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchDataRef.current || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const deltaY = touchDataRef.current.startY - touch.clientY;
    const deltaX = touch.clientX - touchDataRef.current.startX;

    if (Math.abs(deltaY) > 12 && Math.abs(deltaY) > Math.abs(deltaX) * 1.2) {
      touchDataRef.current.isMoving = true;
      const sensitivity = 0.005;

      if (touchDataRef.current.side === 'left') {
        const newBright = Math.max(0.2, Math.min(1.3, touchDataRef.current.initialVal + deltaY * sensitivity));
        setBrightness(newBright);
        const percent = Math.round(((newBright - 0.2) / 1.1) * 100);
        setGestureHUD({
          side: 'left',
          type: 'brightness',
          value: percent
        });
      } else {
        const newVol = Math.max(0, Math.min(1, touchDataRef.current.initialVal + deltaY * sensitivity));
        handleVolumeChange(newVol);
        setGestureHUD({
          side: 'right',
          type: 'volume',
          value: Math.round(newVol * 100)
        });
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, input, select, textarea, .player-controls, .settings-sheet, .episode-drawer')) {
      touchDataRef.current = null;
      return;
    }

    if (!touchDataRef.current) return;

    if (!touchDataRef.current.isMoving) {
      const now = Date.now();
      const x = touchDataRef.current.startX;
      const y = touchDataRef.current.startY;
      const container = containerRef.current;

      if (container) {
        const rect = container.getBoundingClientRect();
        const isLeft = (x - rect.left) < rect.width / 2;
        const timeDiff = now - lastTapRef.current.time;
        const distDiff = Math.hypot(x - lastTapRef.current.x, y - lastTapRef.current.y);

        if (timeDiff < 320 && distDiff < 40) {
          if (singleTapTimerRef.current) {
            clearTimeout(singleTapTimerRef.current);
            singleTapTimerRef.current = null;
          }
          if (isLeft) {
            handleSeek(-10);
          } else {
            handleSeek(10);
          }
          lastTapRef.current = { time: 0, x: 0, y: 0 };
        } else {
          // Single Tap on Mobile: Toggle controls visibility
          lastTapRef.current = { time: now, x, y };
          if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = setTimeout(() => {
            setShowControls((prev) => {
              if (prev) {
                if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
                setActiveSheet(null);
                return false;
              } else {
                resetControlsTimeout();
                return true;
              }
            });
            singleTapTimerRef.current = null;
          }, 260);
        }
      }
    }

    touchDataRef.current = null;
    setTimeout(() => {
      setGestureHUD(null);
    }, 700);
  };

  // PC / Desktop Click on Background Area: Toggle Controls / Play
  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isTouchDeviceRef.current) {
      isTouchDeviceRef.current = false;
      return;
    }

    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, input, select, textarea, .player-controls, .settings-sheet, .episode-drawer')) {
      return;
    }

    if (e.target === containerRef.current || e.target === videoRef.current) {
      togglePlay();
      setShowControls(true);
      resetControlsTimeout();
    }
  };

  const handleScrubberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const target = parseFloat(e.target.value);
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = target;
    setCurrentTime(target);
    // Register the seek target IMMEDIATELY: if the new position can't be
    // buffered and a fatal error occurs, recovery must resume HERE, not at
    // the old playback position (this was the "seek -> back to start" bug).
    if (target > lastGoodTimeRef.current) lastGoodTimeRef.current = target;
  };

  const handleScrubberMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const time = pos * duration;
    setHoverPos(e.clientX - rect.left);
    setHoverTime(time);
  };

  // Master Global Keyboard Shortcuts Engine
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;

      const video = videoRef.current;
      const currentVol = video ? video.volume : volume;

      switch (e.key) {
        case ' ':
        case 'k':
        case 'K':
          e.preventDefault();
          togglePlay();
          break;

        case 's':
        case 'S':
          if (showEndSkip) {
            e.preventDefault();
            handleSkipEndCredits();
          }
          break;

        case 'f':
        case 'F':
          e.preventDefault();
          toggleFullscreen();
          break;

        case 'm':
        case 'M':
          e.preventDefault();
          toggleMute();
          break;

        case 'ArrowLeft':
        case 'j':
        case 'J':
          e.preventDefault();
          handleSeek(-10);
          break;

        case 'ArrowRight':
        case 'l':
        case 'L':
          e.preventDefault();
          handleSeek(10);
          break;

        case 'ArrowUp':
          e.preventDefault();
          handleVolumeChange(currentVol + 0.1);
          break;

        case 'ArrowDown':
          e.preventDefault();
          handleVolumeChange(currentVol - 0.1);
          break;

        case '0':
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
        case '7':
        case '8':
        case '9':
          e.preventDefault();
          handleJumpToPercent(parseInt(e.key));
          break;

        case '>':
        case '.':
          e.preventDefault();
          if (playbackRate < 2) {
            const nextSpeed = playbackRate === 0.5 ? 0.75 : playbackRate === 0.75 ? 1 : playbackRate === 1 ? 1.25 : playbackRate === 1.25 ? 1.5 : 2;
            handleSpeedChange(nextSpeed);
          }
          break;

        case '<':
        case ',':
          e.preventDefault();
          if (playbackRate > 0.5) {
            const prevSpeed = playbackRate === 2 ? 1.5 : playbackRate === 1.5 ? 1.25 : playbackRate === 1.25 ? 1 : playbackRate === 1 ? 0.75 : 0.5;
            handleSpeedChange(prevSpeed);
          }
          break;

        case '?':
        case '/':
          e.preventDefault();
          setShowShortcutsModal((prev) => !prev);
          break;

        case 'p':
        case 'P':
          e.preventDefault();
          togglePiP();
          break;

        case 'Escape':
          e.preventDefault();
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          } else {
            closeVideoPlayer();
          }
          break;

        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    togglePlay,
    toggleFullscreen,
    toggleMute,
    handleSeek,
    handleJumpToPercent,
    handleVolumeChange,
    handleSpeedChange,
    togglePiP,
    closeVideoPlayer,
    handleSkipEndCredits,
    showEndSkip,
    playbackRate,
    volume
  ]);

  if (!activeVideo) return null;

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPercent = duration > 0 ? (bufferedTime / duration) * 100 : 0;

  const activeAudioTrack = audioTracks.find((t) => t.id === selectedAudioTrackId) || audioTracks[0];
  const activeQualityLevel = qualityLevels.find((l) => l.index === selectedQualityIndex) || qualityLevels[0];
  const activeSubtitleTrack = subtitleTracks.find((s) => s.id === selectedSubtitleId) || subtitleTracks[0];

  const nextEpisodeItem =
    activeVideo.isSeries && activeVideo.allEpisodes
      ? activeVideo.allEpisodes.find(
          (ep) => ep.episode === (activeVideo.episodeNumber || 1) + 1
        )
      : null;

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      onMouseMove={handleMouseMove}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="fixed inset-0 z-[100] bg-black flex items-center justify-center select-none overflow-hidden touch-none"
    >
      {/* Video Element with Dynamic Brightness Filter */}
      <video
        ref={videoRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onWaiting={() => setIsLoadingStream(true)}
        onPlaying={() => {
          setIsLoadingStream(false);
          setStreamError(null);
          bgRetryRef.current = 0;
          inPlaceRetryRef.current = 0;
        }}
        onEnded={() => {
          setIsPlaying(false);
          if (activeVideo.isSeries) {
            playNextEpisode();
          }
        }}
        style={{ filter: `brightness(${brightness})` }}
        className="w-full h-full object-contain pointer-events-none transition-[filter] duration-75"
        playsInline
        webkit-playsinline="true"
        x5-playsinline="true"
      />

      {/* Dynamic Subtitle Display Overlay (Transparent Background, High-Contrast Cinema Outline, Bottom Position) */}
      {currentSubtitleText && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 max-w-[94%] sm:max-w-[85%] text-center pointer-events-none z-40 transition-all duration-200 animate-in fade-in duration-75 ${
            showControls ? 'bottom-20 sm:bottom-24 md:bottom-28' : 'bottom-6 sm:bottom-8 md:bottom-10'
          }`}
        >
          <span className="inline-block px-3 py-1 font-bold text-white text-sm sm:text-base md:text-lg lg:text-xl leading-relaxed select-none whitespace-pre-line [text-shadow:_0_2px_4px_rgba(0,0,0,1),_0_0_8px_rgba(0,0,0,0.95),_0_0_2px_rgba(0,0,0,1)]">
            {currentSubtitleText}
          </span>
        </div>
      )}

      {/* Central Play Indicator on Paused State */}
      {!isPlaying && !isLoadingStream && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          className="absolute inset-0 flex items-center justify-center bg-black/35 z-20 cursor-pointer animate-in fade-in duration-150"
        >
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center shadow-2xl shadow-red-950/80 hover:scale-110 active:scale-95 transition-all">
            <Play className="w-8 h-8 sm:w-10 sm:h-10 fill-current ml-1" />
          </div>
        </div>
      )}

      {/* PURE FLOATING LEFT-SIDE SEEK INDICATOR (-10sn) */}
      {sideSeek === 'left' && (
        <div className="absolute left-8 sm:left-24 top-1/2 -translate-y-1/2 pointer-events-none z-50 animate-in fade-in zoom-in-90 duration-150">
          <div className="flex flex-col items-center justify-center text-white space-y-1 drop-shadow-[0_2px_15px_rgba(0,0,0,0.95)]">
            <RotateCcw className="w-14 h-14 sm:w-16 sm:h-16 text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.9)] animate-pulse" />
            <span className="text-sm sm:text-base font-black tracking-wider font-mono drop-shadow-[0_2px_8px_rgba(0,0,0,1)]">-10 sn</span>
          </div>
        </div>
      )}

      {/* PURE FLOATING RIGHT-SIDE SEEK INDICATOR (+10sn) */}
      {sideSeek === 'right' && (
        <div className="absolute right-8 sm:right-24 top-1/2 -translate-y-1/2 pointer-events-none z-50 animate-in fade-in zoom-in-90 duration-150">
          <div className="flex flex-col items-center justify-center text-white space-y-1 drop-shadow-[0_2px_15px_rgba(0,0,0,0.95)]">
            <RotateCw className="w-14 h-14 sm:w-16 sm:h-16 text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.9)] animate-pulse" />
            <span className="text-sm sm:text-base font-black tracking-wider font-mono drop-shadow-[0_2px_8px_rgba(0,0,0,1)]">+10 sn</span>
          </div>
        </div>
      )}

      {/* PURE FLOATING MOBILE GESTURE HUD (Brightness / Volume on swipe) */}
      {gestureHUD && (
        <div
          className={`absolute top-1/2 -translate-y-1/2 pointer-events-none z-50 animate-in fade-in duration-100 ${
            gestureHUD.side === 'left' ? 'left-6 sm:left-12' : 'right-6 sm:right-12'
          }`}
        >
          <div className="flex flex-col items-center space-y-3 min-w-[60px] drop-shadow-[0_2px_15px_rgba(0,0,0,0.95)]">
            {gestureHUD.type === 'brightness' ? (
              gestureHUD.value > 60 ? (
                <Sun className="w-8 h-8 text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)] animate-pulse" />
              ) : gestureHUD.value > 25 ? (
                <SunMedium className="w-8 h-8 text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.8)]" />
              ) : (
                <SunDim className="w-8 h-8 text-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
              )
            ) : (
              gestureHUD.value === 0 ? (
                <VolumeX className="w-8 h-8 text-red-500 drop-shadow-[0_0_12px_rgba(239,68,68,0.9)]" />
              ) : gestureHUD.value > 50 ? (
                <Volume2 className="w-8 h-8 text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
              ) : (
                <Volume1 className="w-8 h-8 text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
              )
            )}

            <div className="w-2.5 h-24 sm:h-28 rounded-full bg-black/50 border border-white/30 overflow-hidden relative flex flex-col justify-end shadow-lg">
              <div
                className={`w-full rounded-full transition-all duration-75 ${
                  gestureHUD.type === 'brightness'
                    ? 'bg-gradient-to-t from-amber-600 to-amber-400'
                    : 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                }`}
                style={{ height: `${gestureHUD.value}%` }}
              />
            </div>

            <span className="text-xs font-black font-mono text-white drop-shadow-[0_2px_6px_rgba(0,0,0,1)]">
              %{gestureHUD.value}
            </span>
          </div>
        </div>
      )}

      {/* SONDAKİ JENERİĞİ ATLA */}
      {showEndSkip && (
        <div className="absolute top-16 sm:top-20 right-4 sm:right-8 z-50 animate-in fade-in slide-in-from-top-3 duration-300">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSkipEndCredits();
            }}
            className="flex items-center gap-2.5 px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-red-600/90 hover:bg-red-600 text-white font-extrabold text-xs sm:text-sm border-2 border-white/40 shadow-[0_4px_25px_rgba(255,20,50,0.7)] hover:scale-105 active:scale-95 transition-all cursor-pointer group"
          >
            <FastForward className="w-4 h-4 sm:w-5 sm:h-5 text-white fill-white group-hover:animate-pulse" />
            <span className="tracking-wide">{activeVideo.isSeries ? 'Sıradaki Bölüme Geç' : 'Jeneriği Atla'}</span>
          </button>
        </div>
      )}

      {/* Stream Error Recovery Overlay */}
      {streamError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-black/90 z-50 animate-in fade-in text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-red-600/20 text-red-500 border border-red-500/40 flex items-center justify-center">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h3 className="text-base font-bold text-white">Yayın Başlatılamadı</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              {streamError}
            </p>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              fatalRetryRef.current = { count: 0, last: 0 };
              bgRetryRef.current = 0;
              loadStream();
            }}
            className="px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-red-950 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Tekrar Dene</span>
          </button>
        </div>
      )}

      {/* PURE FLOATING CENTER HUD */}
      {hud && !gestureHUD && !sideSeek && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40 animate-in fade-in zoom-in-90 duration-150">
          <div className="flex flex-col items-center justify-center text-white space-y-2 drop-shadow-[0_2px_20px_rgba(0,0,0,1)]">
            <hud.icon className="w-16 h-16 sm:w-20 sm:h-20 text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.95)]" />
            <span className="text-base sm:text-lg font-black tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,1)]">{hud.text}</span>
            {hud.subtext && (
              <span className="text-xs text-gray-300 font-mono drop-shadow-[0_2px_6px_rgba(0,0,0,1)]">{hud.subtext}</span>
            )}
          </div>
        </div>
      )}

      {/* Loading Spinner */}
      {isLoadingStream && !streamError && (
        <div className="absolute inset-0 flex items-center justify-center bg-transparent pointer-events-none">
          <div className="w-14 h-14 border-4 border-red-500 border-t-transparent rounded-full animate-spin shadow-2xl drop-shadow-[0_0_12px_rgba(255,40,60,0.8)]" />
        </div>
      )}

      {/* PURE FLOATING CENTER RED PLAY BUTTON WHEN PAUSED */}
      {!isPlaying && !isLoadingStream && !hud && !gestureHUD && !sideSeek && !streamError && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          className="absolute inset-0 flex items-center justify-center bg-transparent cursor-pointer z-40 animate-in fade-in duration-150"
        >
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center shadow-2xl shadow-red-600/70 border-2 border-white/40 scale-100 hover:scale-110 active:scale-95 transition-all duration-200 drop-shadow-[0_4px_25px_rgba(0,0,0,0.9)]">
            <Play className="w-10 h-10 sm:w-12 sm:h-12 fill-white ml-1.5" />
          </div>
        </div>
      )}

      {/* Top Bar Controls */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute top-0 left-0 right-0 p-3 sm:p-6 bg-gradient-to-b from-black/90 via-black/40 to-transparent flex items-center justify-between transition-opacity duration-300 z-50 ${
          showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              closeVideoPlayer();
            }}
            className="p-2 sm:p-2.5 rounded-full bg-black/40 hover:bg-black/60 text-white border border-white/20 transition-all cursor-pointer shadow-lg flex-shrink-0"
            title="Kapat (Esc)"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <div className="min-w-0">
            <h2 className="text-xs sm:text-base md:text-lg font-bold text-white tracking-tight flex items-center gap-2 drop-shadow truncate">
              <span>{activeVideo.title}</span>
            </h2>
            <div className="flex items-center gap-2 text-[10px] sm:text-xs text-gray-300 mt-0.5 drop-shadow">
              <span className="text-gray-300 font-medium">
                {activeAudioTrack.label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Keyboard Shortcuts Button: strictly DESKTOP ONLY */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowShortcutsModal(true);
            }}
            className="hidden md:flex p-2.5 rounded-full bg-black/40 hover:bg-black/60 text-white border border-white/20 cursor-pointer shadow-lg"
            title="Klavye Kısayolları (?)"
          >
            <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      {/* Bottom Control Bar - 100% Mobile & PC Responsive */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`player-controls absolute bottom-0 left-0 right-0 p-2.5 sm:p-5 bg-gradient-to-t from-black/95 via-black/70 to-transparent transition-opacity duration-300 space-y-1.5 sm:space-y-2.5 z-50 max-w-full ${
          showControls ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Scrubber / Progress Bar */}
        <div
          className="relative group/scrub py-1.5 sm:py-2 cursor-pointer"
          onMouseMove={handleScrubberMouseMove}
          onMouseLeave={() => setHoverTime(null)}
        >
          {/* Hover Time Tooltip */}
          {hoverTime !== null && (
            <div
              className="absolute -top-7 transform -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/90 border border-white/20 text-[11px] font-mono text-white pointer-events-none shadow"
              style={{ left: `${hoverPos}px` }}
            >
              {formatTime(hoverTime)}
            </div>
          )}

          {/* Background Track */}
          <div className="relative w-full h-1.5 group-hover/scrub:h-2.5 rounded-full bg-white/20 overflow-hidden transition-all">
            <div
              className="absolute top-0 left-0 bottom-0 bg-white/30 rounded-full transition-all"
              style={{ width: `${bufferedPercent}%` }}
            />
            <div
              className="absolute top-0 left-0 bottom-0 bg-gradient-to-r from-red-600 to-amber-500 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleScrubberChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
        </div>

        {/* Buttons and Settings Bar */}
        <div className="flex items-center justify-between gap-1 sm:gap-2 w-full max-w-full">
          
          {/* Left Controls */}
          <div className="flex items-center gap-1 sm:gap-2.5 min-w-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
              className="p-2 sm:p-3 rounded-full bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-950/60 transition-all cursor-pointer active:scale-95 flex-shrink-0"
              title={isPlaying ? 'Duraklat (Boşluk / K)' : 'Oynat (Boşluk / K)'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 sm:w-5 sm:h-5" /> : <Play className="w-3.5 h-3.5 sm:w-5 sm:h-5 fill-white ml-0.5" />}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSeek(-10);
              }}
              className="p-1.5 sm:p-2 rounded-full bg-black/40 hover:bg-black/60 text-gray-200 hover:text-white border border-white/20 transition-all cursor-pointer active:scale-95 shadow flex-shrink-0"
              title="10sn Geri"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSeek(10);
              }}
              className="p-1.5 sm:p-2 rounded-full bg-black/40 hover:bg-black/60 text-gray-200 hover:text-white border border-white/20 transition-all cursor-pointer active:scale-95 shadow flex-shrink-0"
              title="10sn İleri"
            >
              <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            {/* Next Episode Button if series */}
            {activeVideo.isSeries && nextEpisodeItem && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  playNextEpisode();
                }}
                className="hidden xs:flex p-1.5 sm:p-2 rounded-full bg-black/40 hover:bg-black/60 text-gray-200 hover:text-white border border-white/20 transition-all cursor-pointer active:scale-95 shadow flex-shrink-0"
                title={`Sıradaki Bölüm (${nextEpisodeItem.episode}. Bölüm)`}
              >
                <SkipForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}

            {/* Volume Control on Desktop */}
            <div className="hidden sm:flex items-center gap-2 group/volume flex-shrink-0">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMute();
                }}
                className="p-2 rounded-full hover:bg-white/10 text-gray-300 hover:text-white transition-all cursor-pointer"
                title="Sesi Aç/Kapat (M)"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-5 h-5 text-red-500" />
                ) : (
                  <Volume2 className="w-5 h-5" />
                )}
              </button>

              <div className="w-16 sm:w-24 hidden group-hover/volume:block transition-all">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-full h-1 bg-white/30 rounded-full cursor-pointer accent-red-600"
                />
              </div>
            </div>

            {/* Time Stamp */}
            <div className="text-[10px] sm:text-xs font-mono text-gray-300 font-medium ml-0.5 sm:ml-1 flex-shrink-0">
              <span>{formatTime(currentTime)}</span>
              <span className="text-gray-500 mx-0.5">/</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Right Controls (Ses, Altyazı, Kalite, Hız, Bölümler, Tam Ekran) */}
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            
            {/* Audio Track / Dubbing Switcher */}
            <div className="relative flex-shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSheet(activeSheet === 'audio' ? null : 'audio');
                }}
                className={`flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-semibold border transition-all cursor-pointer shadow ${
                  activeSheet === 'audio'
                    ? 'bg-red-600 text-white border-red-500 shadow-red-950'
                    : 'bg-black/50 hover:bg-black/70 text-gray-200 hover:text-white border-white/20'
                }`}
                title="Ses & Dublaj"
              >
                <Languages className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-red-400" />
                <span>{activeAudioTrack.label.split(' ')[0]}</span>
              </button>

              {activeSheet === 'audio' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="settings-dropdown absolute bottom-full right-0 mb-3 w-48 bg-[#0e1017] rounded-3xl p-2.5 shadow-2xl border border-white/20 z-[999] animate-in fade-in slide-in-from-bottom-2 duration-150 max-h-56 overflow-y-auto overscroll-contain"
                >
                  <span className="text-[10px] font-bold text-gray-400 px-2.5 py-1 block uppercase tracking-wider">
                    Ses & Dublaj
                  </span>
                  <div className="space-y-1">
                    {audioTracks.map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAudioTrackChange(track.id);
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded-full text-xs flex items-center justify-between transition-all cursor-pointer ${
                          selectedAudioTrackId === track.id
                            ? 'bg-red-600/30 text-red-400 font-bold border border-red-500/40'
                            : 'hover:bg-white/10 text-gray-300'
                        }`}
                      >
                        <span>{track.label}</span>
                        {selectedAudioTrackId === track.id && <Check className="w-3.5 h-3.5 text-red-400" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Subtitle Track Switcher (Only renders IF real subtitles exist: subtitleTracks.length > 1) */}
            {subtitleTracks.length > 1 && (
              <div className="relative flex-shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSheet(activeSheet === 'subtitles' ? null : 'subtitles');
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-semibold border transition-all cursor-pointer shadow ${
                    activeSheet === 'subtitles'
                      ? 'bg-amber-500 text-black border-amber-400 shadow-amber-950'
                      : selectedSubtitleId !== 'off'
                      ? 'bg-amber-500/25 text-amber-300 border-amber-500/40 hover:bg-amber-500/40'
                      : 'bg-black/50 hover:bg-black/70 text-gray-200 hover:text-white border-white/20'
                  }`}
                  title="Altyazı Seçimi"
                >
                  <Subtitles className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${selectedSubtitleId !== 'off' ? 'text-amber-400' : 'text-gray-300'}`} />
                  <span>{selectedSubtitleId === 'off' ? 'Altyazı' : activeSubtitleTrack.label.split(' ')[0]}</span>
                </button>

                {activeSheet === 'subtitles' && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="settings-dropdown absolute bottom-full right-0 mb-3 w-56 sm:w-60 bg-[#0e1017] rounded-3xl p-2.5 shadow-2xl border border-white/20 z-[999] animate-in fade-in slide-in-from-bottom-2 duration-150 max-h-72 overflow-y-auto overscroll-contain"
                  >
                    <span className="text-[10px] font-bold text-gray-400 px-2.5 py-1 block uppercase tracking-wider">
                      Altyazı Seçimi
                    </span>

                    <div className="space-y-1">
                      {subtitleTracks.map((track) => (
                        <button
                          key={track.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSubtitleChange(track.id);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-2xl text-xs flex items-center justify-between transition-all cursor-pointer ${
                            selectedSubtitleId === track.id
                              ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40'
                              : 'hover:bg-white/10 text-gray-300'
                          }`}
                        >
                          <div className="flex flex-col min-w-0 pr-2">
                            <span className="font-semibold text-white truncate">{track.label}</span>
                            {track.sublabel && (
                              <span className="text-[10px] text-gray-400 truncate">{track.sublabel}</span>
                            )}
                          </div>
                          {selectedSubtitleId === track.id && <Check className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quality Level Switcher (Only renders IF multiple quality options exist) */}
            {qualityLevels.filter((l) => l.index !== -1).length > 1 && (
              <div className="relative flex-shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSheet(activeSheet === 'quality' ? null : 'quality');
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-semibold border transition-all cursor-pointer shadow ${
                    activeSheet === 'quality'
                      ? 'bg-amber-500 text-black border-amber-400 shadow-amber-950'
                      : 'bg-black/50 hover:bg-black/70 text-gray-200 hover:text-white border-white/20'
                  }`}
                  title="Video Kalitesi"
                >
                  <Sliders className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400" />
                  <span>{selectedQualityIndex === -1 ? 'Oto' : `${activeQualityLevel.height}p`}</span>
                </button>

                {activeSheet === 'quality' && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="settings-dropdown absolute bottom-full right-0 mb-3 w-44 bg-[#0e1017] rounded-3xl p-2.5 shadow-2xl border border-white/20 z-[999] animate-in fade-in slide-in-from-bottom-2 duration-150 max-h-56 overflow-y-auto overscroll-contain"
                  >
                    <span className="text-[10px] font-bold text-gray-400 px-2.5 py-1 block uppercase tracking-wider">
                      Çözünürlük
                    </span>
                    <div className="space-y-1">
                      {qualityLevels.map((lvl) => (
                        <button
                          key={lvl.index}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQualityChange(lvl.index);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-full text-xs flex items-center justify-between transition-all cursor-pointer ${
                            selectedQualityIndex === lvl.index
                              ? 'bg-amber-500/30 text-amber-300 font-bold border border-amber-500/40'
                              : 'hover:bg-white/10 text-gray-300'
                          }`}
                        >
                          <span>{lvl.label}</span>
                          {selectedQualityIndex === lvl.index && <Check className="w-3.5 h-3.5 text-amber-400" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Playback Speed Button */}
            <div className="relative flex-shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSheet(activeSheet === 'speed' ? null : 'speed');
                }}
                className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-mono font-semibold border transition-all cursor-pointer shadow ${
                  activeSheet === 'speed'
                    ? 'bg-white text-black border-white shadow'
                    : 'bg-black/50 hover:bg-black/70 text-gray-300 hover:text-white border-white/20'
                }`}
                title="Oynatma Hızı"
              >
                {playbackRate}x
              </button>

              {activeSheet === 'speed' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="settings-dropdown absolute bottom-full right-0 mb-3 w-32 bg-[#0e1017] rounded-3xl p-2.5 shadow-2xl border border-white/20 z-[999] animate-in fade-in slide-in-from-bottom-2 duration-150 max-h-56 overflow-y-auto overscroll-contain"
                >
                  <span className="text-[10px] font-bold text-gray-400 px-2 py-1 block uppercase tracking-wider">
                    Hız Seçimi
                  </span>
                  <div className="space-y-0.5">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSpeedChange(spd);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center justify-between cursor-pointer ${
                          playbackRate === spd
                            ? 'bg-red-600/30 text-red-400 font-bold'
                            : 'hover:bg-white/10 text-gray-300'
                        }`}
                      >
                        <span>{spd === 1 ? '1x (Normal)' : `${spd}x`}</span>
                        {playbackRate === spd && <Check className="w-3 h-3 text-red-500" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Series Episode Selector Button */}
            {activeVideo.isSeries && activeVideo.allEpisodes && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSheet(activeSheet === 'episodes' ? null : 'episodes');
                }}
                className={`flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-semibold border transition-all cursor-pointer shadow flex-shrink-0 ${
                  activeSheet === 'episodes'
                    ? 'bg-red-600 text-white border-red-500 shadow-red-950'
                    : 'bg-red-600/30 hover:bg-red-600/50 border-red-500/40 text-red-300'
                }`}
                title="Bölümler"
              >
                <Tv className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>Bölüm {activeVideo.episodeNumber}</span>
              </button>
            )}

            {/* PiP Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                togglePiP();
              }}
              className="p-2 rounded-full hover:bg-white/10 text-gray-300 hover:text-white transition-all cursor-pointer hidden sm:block flex-shrink-0"
              title="Pencere İçinde Pencere (P)"
            >
              <PictureInPicture className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Fullscreen Toggle Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleFullscreen();
              }}
              className="p-1.5 sm:p-2.5 rounded-full hover:bg-white/10 text-gray-300 hover:text-white transition-all cursor-pointer flex-shrink-0"
              title={isFullscreen ? 'Tam Ekrandan Çık (F)' : 'Tam Ekran (F)'}
            >
              {isFullscreen ? <Minimize className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>

          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DİZİ BÖLÜMLERİ SEÇİM PANELİ (In-Player Multi-Season & Episode Drawer) */}
      {/* ========================================================================= */}
      {activeSheet === 'episodes' && activeVideo.isSeries && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="episode-drawer absolute inset-y-0 right-0 w-72 sm:w-80 md:w-96 bg-[#0c0e17] border-l border-white/15 z-[999] p-3.5 sm:p-5 flex flex-col shadow-2xl animate-in slide-in-from-right duration-200"
        >
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-white/10">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />
              <div>
                <h3 className="text-xs sm:text-base font-bold text-white">
                  {drawerSeasonNum}. Sezon Bölümleri
                </h3>
                <p className="text-[10px] sm:text-[11px] text-gray-400">
                  1080p Türkçe Dublaj
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveSheet(null)}
              className="p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* In-Player Multi-Season Switcher Pills */}
          {availableSeasonKeys.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-2.5 border-b border-white/10">
              {availableSeasonKeys.map((sKey) => {
                const sNum = parseInt(sKey.replace(/\D/g, ''), 10) || 1;
                const isSelected = selectedDrawerSeason === sKey;
                return (
                  <button
                    key={`drawer-season-${sKey}`}
                    onClick={() => setSelectedDrawerSeason(sKey)}
                    className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-red-600 text-white shadow-lg'
                        : 'bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10'
                    }`}
                  >
                    {sNum}. Sezon
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
            {drawerEpisodes.map((ep: GithubEpisode) => {
              const isCurrent = ep.episode === activeVideo.episodeNumber && selectedDrawerSeason === (activeVideo.seasonKey || `s${activeVideo.seasonNumber || 1}`);
              const epStillUrl = ep.still_path
                ? getImageUrl(ep.still_path, 'w500')
                : getBackdropUrl(activeVideo.media.backdrop_path);

              return (
                <div
                  key={`${selectedDrawerSeason}-${ep.episode}`}
                  onClick={() => {
                    playMedia(activeVideo.media, selectedDrawerSeason, ep.episode);
                    setActiveSheet(null);
                  }}
                  className={`p-2 sm:p-2.5 rounded-xl border transition-all cursor-pointer flex gap-2.5 items-center group ${
                    isCurrent
                      ? 'bg-red-950/60 border-red-500/80 shadow-lg shadow-red-950/60 ring-1 ring-red-500'
                      : 'bg-white/5 hover:bg-white/10 border-white/5 hover:border-red-500/40'
                  }`}
                >
                  <div className="relative w-20 sm:w-28 aspect-video rounded-lg overflow-hidden bg-black/60 flex-shrink-0 shadow">
                    <img
                      src={epStillUrl}
                      alt={ep.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shadow ${isCurrent ? 'bg-red-600 text-white' : 'bg-black/60 text-white group-hover:bg-red-600'}`}>
                        <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-current ml-0.5" />
                      </div>
                    </div>
                    <div className="absolute bottom-0.5 right-0.5 px-1.5 py-0.2 rounded-full bg-black/80 text-[8px] sm:text-[9px] font-bold text-gray-300">
                      {ep.runtime || 22} dk
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] sm:text-[10px] font-bold text-red-400 uppercase">
                        {drawerSeasonNum}. Sezon • Bölüm {ep.episode}
                      </span>
                      {isCurrent && (
                        <span className="px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[8px] sm:text-[9px] font-bold">
                          Oynatılıyor
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-white truncate group-hover:text-red-400 transition-colors">
                      {ep.name}
                    </h4>
                    <span className="text-[10px] text-emerald-400 font-semibold">
                      1080p Türkçe Dublaj
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Next Episode Auto Prompt Overlay */}
      {showNextPrompt && activeVideo.isSeries && nextEpisodeItem && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-20 sm:bottom-24 right-4 sm:right-8 bg-[#0e1017] rounded-3xl p-4 sm:p-5 border border-red-500/50 shadow-2xl max-w-sm w-[calc(100vw-32px)] z-50 animate-in slide-in-from-bottom-5 duration-300"
        >
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5 text-xs font-black text-red-400">
              <Sparkles className="w-4 h-4" />
              <span>Sıradaki Bölüm Başlıyor ({countdownSeconds}s)</span>
            </div>
            <button
              onClick={() => {
                setShowNextPrompt(false);
                setIsCountdownCancelled(true);
                if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
              }}
              className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
              title="Geri Sayımı İptal Et"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex gap-3 items-center mb-3.5">
            <div className="relative w-24 aspect-video rounded-xl overflow-hidden bg-black/60 flex-shrink-0 shadow">
              <img
                src={
                  nextEpisodeItem.still_path
                    ? getImageUrl(nextEpisodeItem.still_path, 'w300')
                    : getBackdropUrl(activeVideo.media.backdrop_path)
                }
                alt={nextEpisodeItem.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                <Play className="w-4 h-4 fill-white text-white" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-bold text-gray-400 block uppercase">
                Bölüm {nextEpisodeItem.episode}
              </span>
              <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                {nextEpisodeItem.name}
              </h4>
              <span className="text-[10px] text-gray-400 font-medium">
                {nextEpisodeItem.runtime || 22} dk
              </span>
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mb-3">
            <div
              className="h-full bg-gradient-to-r from-red-600 to-amber-500 rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `${(countdownSeconds / 5) * 100}%` }}
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={playNextEpisode}
              className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-lg shadow-red-950 cursor-pointer"
            >
              <span>Hemen Başlat</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setShowNextPrompt(false);
                setIsCountdownCancelled(true);
                if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
              }}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 text-xs font-semibold cursor-pointer"
            >
              İptal
            </button>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal (DESKTOP ONLY) */}
      {showShortcutsModal && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 bg-black/85 flex items-center justify-center p-4 z-[999] animate-in fade-in duration-200"
        >
          <div className="max-w-lg w-full bg-[#0e1017] rounded-3xl p-6 border border-white/15 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-full bg-red-600/20 text-red-400 border border-red-500/30">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">
                  Klavye Kısayolları (PC)
                </h3>
              </div>
              <button
                onClick={() => setShowShortcutsModal(false)}
                className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-gray-300">Oynat / Duraklat</span>
                <kbd className="px-2 py-0.5 rounded-full bg-black/60 border border-white/20 font-mono text-amber-400 font-bold">Boşluk / K</kbd>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-gray-300">Jeneriği Atla</span>
                <kbd className="px-2 py-0.5 rounded-full bg-black/60 border border-white/20 font-mono text-amber-400 font-bold">S</kbd>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-gray-300">Tam Ekran</span>
                <kbd className="px-2 py-0.5 rounded-full bg-black/60 border border-white/20 font-mono text-amber-400 font-bold">F</kbd>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-gray-300">10sn Geri / İleri</span>
                <kbd className="px-2 py-0.5 rounded-full bg-black/60 border border-white/20 font-mono text-amber-400 font-bold">← / → (J/L)</kbd>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-gray-300">Ses Seviyesi</span>
                <kbd className="px-2 py-0.5 rounded-full bg-black/60 border border-white/20 font-mono text-amber-400 font-bold">↑ / ↓</kbd>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-gray-300">Sesi Aç / Kapat</span>
                <kbd className="px-2 py-0.5 rounded-full bg-black/60 border border-white/20 font-mono text-amber-400 font-bold">M</kbd>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-gray-300">% Zaman Atlama</span>
                <kbd className="px-2 py-0.5 rounded-full bg-black/60 border border-white/20 font-mono text-amber-400 font-bold">0 .. 9</kbd>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-gray-300">Hızlandır / Yavaşlat</span>
                <kbd className="px-2 py-0.5 rounded-md bg-black/60 border border-white/20 font-mono text-amber-400 font-bold">&lt; / &gt;</kbd>
              </div>
            </div>

            <button
              onClick={() => setShowShortcutsModal(false)}
              className="w-full py-3 rounded-full bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer transition-colors shadow-lg shadow-red-950"
            >
              Tamam, Kapat
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
