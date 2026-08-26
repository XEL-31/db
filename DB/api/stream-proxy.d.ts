// Tip bildirimi: api/stream-proxy.js (CommonJS)
import type { IncomingMessage, ServerResponse } from 'node:http';
declare function proxyHandler(req: IncomingMessage, res: ServerResponse): void;
export = proxyHandler;
