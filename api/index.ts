import type { VercelRequest, VercelResponse } from '@vercel/node';
import os from 'node:os';
import path from 'node:path';
import { createMuseumApp } from '../server.ts';

const isServerless = Boolean(
  process.env.VERCEL || process.env.VERCEL_ENV || process.env.NOW_REGION
);
const tmpRoot = process.env.MUSEUM_TMP_DIR || os.tmpdir();
const dbPath = isServerless ? path.join(tmpRoot, 'our-love-museum', 'museum.db') : undefined;
const uploadDir = isServerless ? path.join(tmpRoot, 'our-love-museum', 'uploads') : undefined;

const { app } = createMuseumApp({ dbPath, uploadDir });

function restoreOriginalApiUrl(req: VercelRequest): void {
  const currentUrl = req.url || '/';
  const pathname = currentUrl.split('?')[0];
  if (pathname !== '/api' && pathname !== '/api/index') {
    return;
  }

  const originalHeader =
    req.headers['x-vercel-original-uri'] ??
    req.headers['x-forwarded-uri'] ??
    req.headers['x-rewrite-url'];

  const originalUri = Array.isArray(originalHeader) ? originalHeader[0] : originalHeader;
  if (typeof originalUri === 'string' && originalUri.startsWith('/api/')) {
    req.url = originalUri;
  }
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  restoreOriginalApiUrl(req);
  return app(req, res);
}
