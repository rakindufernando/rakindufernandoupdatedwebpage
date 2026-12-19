import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import test from 'node:test';
import worker from '../dist/server/index.js';

const data = JSON.parse(await readFile(new URL('../app/lib/photography.json', import.meta.url), 'utf8'));
const config = JSON.parse(await readFile(new URL('../app/lib/site-config.json', import.meta.url), 'utf8'));
const path = '/photography_rakistudios.html';
const env = { ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
const render = path => worker.fetch(new Request(`https://preview.example${path}`, { headers: { accept: 'text/html' } }), env, ctx);
const decode = text => text.replaceAll('&#x27;', "'").replaceAll('&#39;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');

test('photography legacy URL renders all 28 stories, links and seven complete gear entries before JavaScript', async () => {
  const response = await render(path); assert.equal(response.status, 200);
  const html = decode(await response.text());
  assert.equal(data.photos.length, 28); assert.equal(data.gear.length, 7);
  assert.equal(new Set(data.photos.map(photo => photo.id)).size, 28);
  for (const photo of data.photos) {
    assert.ok(html.includes(photo.title), photo.title);
    assert.ok(html.includes(photo.caption), photo.caption);
    assert.ok(html.includes(`id="${photo.id}"`));
    assert.ok(html.includes(`src="${photo.src}"`));
    assert.ok(html.includes(`href="${photo.albumUrl}"`));
    assert.ok(photo.width > 0 && photo.height > 0);
    assert.equal(new URL(photo.albumUrl).protocol, 'https:');
  }
  for (const item of data.gear) {
    assert.ok(html.includes(item.name));
    for (const spec of item.specs) assert.ok(html.includes(spec), spec);
  }
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
  assert.ok(html.includes('Primary navigation') && html.includes('DESIGNED AND DEVELOPED BY RAKINDU FERNANDO WITH OPENAI'));
  const renderedDates = [...html.matchAll(/<figure[^>]*data-date="([^"]+)"/g)].map(match => match[1]);
  assert.equal(renderedDates.length,28);
  assert.deepEqual(renderedDates, [...renderedDates].sort().reverse());
  for(const date of renderedDates) assert.ok(html.toLowerCase().includes(`datetime="${date}"`));
  assert.ok(html.includes('Newest to oldest'));
});

test('studio renders its own camera stage while the main portfolio keeps its original scene', async () => {
  const studio = await (await render(path)).text();
  const home = await (await render('/')).text();
  assert.ok(studio.includes('class="raki-camera-stage" aria-hidden="true"'));
  assert.ok(studio.includes('raki-lens-story') && studio.includes('raki-lens-photograph'));
  assert.ok(!studio.includes('class="webgl-scene"'));
  assert.ok(home.includes('class="webgl-scene"'));
  assert.ok(!home.includes('class="raki-camera-stage"'));
});

test('all photography images retain their exact downloaded original bytes in the build', async () => {
  for (const image of [...data.photos, ...data.gear, data.logo]) {
    const original = await readFile(new URL('../public' + image.src, import.meta.url));
    const built = await readFile(new URL('../dist/client' + image.src, import.meta.url));
    assert.equal(createHash('sha256').update(original).digest('hex'), image.sha256, image.src);
    assert.deepEqual(built, original, image.src);
  }
});

test('both existing Raki Studios logos and the portfolio data match their expected Git blobs', async () => {
  const expected = {
    'app/portfolio-data.json': '95ea763ee9ce7c6c3fb94e5f90fdb69f80a7d1a6',
    'public/media/logos/raki-studios.webp': '9cff01008a3302812ecf72372a104c39c846c9d5',
    'public/media/projects/raki-studios.webp': 'f39c8f255f64d30e0d21a602bade05efc2dfe578',
  };
  for (const [file, sha] of Object.entries(expected)) {
    const bytes = await readFile(new URL('../' + file, import.meta.url));
    const hash = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    assert.equal(hash, sha, file);
  }
});

test('the photography project routes internally and the page has canonical metadata and image structured data', async () => {
  const category = await (await render('/work/photography')).text();
  assert.ok(category.includes(`href="${path}"`));
  assert.ok(category.includes('Explore photography'));
  const html = await (await render(path)).text();
  assert.ok(html.includes(`<link rel="canonical" href="${config.url}${path}"`));
  assert.match(html, /<title>Raki Studios Photography \| Rakindu Fernando<\/title>/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  const graph = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap(match => JSON.parse(match[1])['@graph']);
  const page = graph.find(item => item['@id'] === `${config.url}${path}#webpage`);
  assert.equal(page.mainEntity.numberOfItems, 28);
  assert.equal(page.mainEntity.itemListElement.length, 28);
  assert.ok(graph.some(item => item['@type'] === 'BreadcrumbList'));
  const again = await render(path); assert.equal(again.status, 200);
});
