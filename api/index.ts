import type { VercelRequest, VercelResponse } from '@vercel/node';
import path from 'node:path';
import { createMuseumApp } from '../server.ts';

const dbPath = process.env.VERCEL ? path.join('/tmp', 'museum.db') : undefined;
const uploadDir = process.env.VERCEL ? path.join('/tmp', 'uploads') : undefined;

const { app } = createMuseumApp({ dbPath, uploadDir });

export default function handler(req: VercelRequest, res: VercelResponse) {
  return app(req as any, res as any);
}
