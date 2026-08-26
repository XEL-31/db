import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import proxyHandler from './api/stream-proxy.js';

/**
 * Stream hosts such as srv*.cdnimages*.shop answer 404 to DESKTOP browser
 * User-Agents and only serve MOBILE User-Agents. A web page cannot change
 * the User-Agent of its own requests, so this same-origin endpoint fetches
 * the stream server-side with a mobile UA and streams the bytes back.
 *
 * Usage: /api/stream-proxy?u=<absolute stream url>
 *        /api/stream-proxy?u=<url>&rs=<rangeStart>&re=<rangeEnd>
 *
 * Birebir aynı dosya (api/stream-proxy.js) üretimde Vercel fonksiyonu
 * olarak çalışır — dev/preview davranışı canlıyla aynıdır.
 */
function streamProxyPlugin(): Plugin {
  return {
    name: 'stream-proxy',
    configureServer(server) {
      server.middlewares.use('/api/stream-proxy', (req, res) => {
        void proxyHandler(req, res);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/stream-proxy', (req, res) => {
        void proxyHandler(req, res);
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), streamProxyPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
