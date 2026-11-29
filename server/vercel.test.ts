import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';

test('Vercel serverless handler serves /api/* routes cleanly under VERCEL=1 using temp storage', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'museum-vercel-test-'));
  const prevVercel = process.env.VERCEL;
  const prevTmp = process.env.MUSEUM_TMP_DIR;

  process.env.VERCEL = '1';
  process.env.MUSEUM_TMP_DIR = tmpDir;

  let server: http.Server | null = null;
  try {
    const mod = await import('../api/index.ts');
    const handler = mod.default;
    assert.equal(typeof handler, 'function');

    server = http.createServer((req, res) => {
      handler(req as never, res as never);
    });
    await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}`;

    // Verify DB was initialized inside tmpDir rather than process.cwd()/data
    assert.equal(fs.existsSync(path.join(tmpDir, 'our-love-museum', 'museum.db')), true);

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), { ok: true });

    const contentRes = await fetch(`${baseUrl}/api/museum-content`);
    assert.equal(contentRes.status, 200);
    const contentJson = (await contentRes.json()) as {
      photos: unknown[];
      videos: unknown[];
      texts: unknown[];
      secretPasswordConfigured: boolean;
    };
    assert.ok(Array.isArray(contentJson.photos) && contentJson.photos.length > 0);
    assert.ok(Array.isArray(contentJson.videos) && contentJson.videos.length > 0);
    assert.ok(Array.isArray(contentJson.texts) && contentJson.texts.length > 0);
    assert.equal(contentJson.secretPasswordConfigured, true);

    // Simulated Vercel rewrite header where req.url is rewritten to /api
    const rewrittenRes = await fetch(`${baseUrl}/api`, {
      headers: { 'x-vercel-original-uri': '/api/museum-content' },
    });
    assert.equal(rewrittenRes.status, 200);
    const rewrittenJson = (await rewrittenRes.json()) as { photos: unknown[] };
    assert.ok(Array.isArray(rewrittenJson.photos) && rewrittenJson.photos.length > 0);

    const guestRes = await fetch(`${baseUrl}/api/guestbook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        author: 'Vercel Test',
        message: 'Testing serverless API persistence.',
        stamp: '♡',
      }),
    });
    assert.equal(guestRes.status, 201);

    const pwRes = await fetch(`${baseUrl}/api/secret/verify-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'jooju8590921934' }),
    });
    assert.equal(pwRes.status, 200);
    const pwJson = (await pwRes.json()) as { ok: boolean; unlocked: boolean };
    assert.equal(pwJson.ok, true);
    assert.equal(pwJson.unlocked, true);
  } finally {
    if (server) {
      await new Promise<void>((resolve) => server!.close(() => resolve()));
    }
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    if (prevTmp === undefined) delete process.env.MUSEUM_TMP_DIR;
    else process.env.MUSEUM_TMP_DIR = prevTmp;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
