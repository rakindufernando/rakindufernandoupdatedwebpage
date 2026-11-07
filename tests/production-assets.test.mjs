import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import test from 'node:test';
import worker from '../dist/server/index.js';

const client = resolve('dist/client');
const paths = ['/', ...['ui-ux-design', 'software-development', 'graphic-design', 'videography', 'photography'].map(slug => `/work/${slug}`), '/work/ui-ux-design/techtrend', '/work/software-development/pos-system', '/photography_rakistudios.html'];
const env = { ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };

test('rendered scripts, styles, images, icons and fonts exist in the production package', async () => {
  const references = new Set();
  for (const path of paths) {
    const response = await worker.fetch(new Request(`https://preview.example${path}`, { headers: { accept: 'text/html' } }), env, ctx);
    assert.equal(response.status, 200);
    const html = await response.text();
    for (const tag of html.match(/<(?:img|script|link|source)\b[^>]*>/g) ?? []) {
      const href = tag.match(/(?:src|href)="([^"]+)"/)?.[1];
      if (!href?.startsWith('/') || href === '/manifest.webmanifest') continue;
      if (tag.startsWith('<link') && !/rel="(?:stylesheet|preload|modulepreload|icon|apple-touch-icon)"/.test(tag)) continue;
      references.add(decodeURIComponent(href.split('?')[0]));
    }
  }
  for (const path of references) assert.ok((await stat(resolve(client, `.${path}`))).isFile(), path);
  assert.ok(references.size > 60);
  for (const file of (await readdir(client, { recursive: true })).filter(name => name.endsWith('.css'))) {
    const content = await readFile(resolve(client, file), 'utf8');
    for (const match of content.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)/g)) {
      const value = match[1] ?? match[2] ?? match[3];
      if (/^(data:|https?:|#)/.test(value)) continue;
      const path = decodeURIComponent(value.split('?')[0]);
      const local = path.startsWith('/') ? resolve(client, `.${path}`) : resolve(dirname(resolve(client, file)), path);
      assert.ok((await stat(local)).isFile(), `${file} -> ${path}`);
    }
  }
});
