import { createReadStream, existsSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Production: serves the built web app (apps/web/dist) with SPA fallback.
const ROOT = resolve(fileURLToPath(new URL('../../web/dist', import.meta.url)));

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

// The single-device train game, linked from its lobby card. Only page, script and audio files are served.
const SOLO_PREFIX = '/scenario-proposals/prototype/';
const SOLO_ROOT = resolve(fileURLToPath(new URL('../../../scenario-proposals/prototype', import.meta.url)));
const SOLO_TYPES = new Set(['.html', '.js', '.mp3']);

/** Serves the train game; returns false when the request is not for it. Runs in dev and production. */
export function serveSolo(req: IncomingMessage, res: ServerResponse): boolean {
  const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
  if (!urlPath.startsWith(SOLO_PREFIX)) return false;
  const file = normalize(join(SOLO_ROOT, urlPath.slice(SOLO_PREFIX.length)));
  if (!file.startsWith(SOLO_ROOT) || !SOLO_TYPES.has(extname(file)) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404).end();
    return true;
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)]!, 'Cache-Control': 'no-cache' });
  createReadStream(file).pipe(res);
  return true;
}

export function serveStatic(req: IncomingMessage, res: ServerResponse) {
  if (serveSolo(req, res)) return;
  const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
  let file = normalize(join(ROOT, urlPath));
  if (!file.startsWith(ROOT)) {
    res.writeHead(403).end();
    return;
  }
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(ROOT, 'index.html');
  if (!existsSync(file)) {
    res.writeHead(404).end('Build the web app first: npm run build');
    return;
  }
  const hashed = file.includes(`${join(ROOT, 'assets')}`);
  res.writeHead(200, {
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  createReadStream(file).pipe(res);
}
