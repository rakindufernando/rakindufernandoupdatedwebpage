import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import worker from '../dist/server/index.js';

const path = '/work/software-development/pos-system';
const readJson = async file => JSON.parse(await readFile(new URL(file, import.meta.url), 'utf8'));
const { screens } = await readJson('../app/lib/pos-screens.json');
const content = await readJson('../app/lib/pos-content.json');
const config = await readJson('../app/lib/site-config.json');
const projects = await readJson('../app/portfolio-data.json');
const env = { ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
const render = route => worker.fetch(new Request(`https://preview.example${route}`, { headers: { accept: 'text/html' } }), env, ctx);
const decode = value => value.replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>');
const normalize = value => value.replace(/\s+/g, ' ').trim();
const labels = ['Welcome Screen', 'Login Screen', 'Cashier Welcome', 'Cashier Transaction', 'Admin Dashboard', 'Product Management', 'Inventory Page', 'Sales Transactions', 'User Management'];

test('POS renders every original paragraph, feature and all nine screen figures before JavaScript', async () => {
  const response = await render(path);
  assert.equal(response.status, 200);
  const html = decode(await response.text());
  const semantic = html.replace(/<script\b[^>]*>.*?<\/script>/gs, '').replace(/<style\b[^>]*>.*?<\/style>/gs, '');
  const text = normalize(semantic.replace(/<[^>]+>/g, ' '));
  const figures = [...semantic.matchAll(/<figure\b[^>]*data-case-screen="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(figures, screens.map(screen => screen.id));
  assert.equal(figures.length, 9);
  assert.deepEqual(screens.map(screen => screen.label), labels);
  assert.equal((semantic.match(/<h1[ >]/g) ?? []).length, 1);
  const ids = [...semantic.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'all section and screenshot IDs are unique');
  for (const screen of screens) {
    assert.ok(semantic.includes(`href="${screen.src}"`), screen.label);
    assert.ok(semantic.includes(`alt="POS System ${screen.label}, original desktop application screenshot"`), screen.label);
    assert.ok(text.includes(screen.label));
  }
  assert.ok(text.includes(content.subtitle));
  assert.ok(text.includes(normalize(projects.find(project => project.id === 'project-09').description)));
  for (const section of content.sections) {
    assert.ok(text.includes(section.title), section.title);
    for (const paragraph of section.paragraphs) assert.ok(text.includes(normalize(paragraph)), paragraph.slice(0, 80));
  }
  assert.equal(content.featureGroups.flatMap(group => group.items).length, 8);
  for (const group of content.featureGroups) {
    assert.ok(text.includes(group.title));
    for (const item of group.items) {
      assert.ok(text.includes(item.title));
      assert.ok(text.includes(normalize(item.description)), item.title);
    }
  }
  assert.ok(semantic.includes(`src="${content.videoEmbed}"`));
  assert.ok(semantic.includes('href="https://www.youtube.com/watch?v=-3z3Zg9n6jM"'));
  for (const iframe of semantic.match(/<iframe\b[^>]*>/g) ?? []) {
    assert.match(iframe, /title="[^"]+"/);
    assert.match(iframe, /loading="lazy"/);
  }
});

test('all nine screenshot files match their original repository Git blobs and production assets', async () => {
  for (const asset of screens) {
    const original = await readFile(new URL(`../public${asset.src}`, import.meta.url));
    const built = await readFile(new URL(`../dist/client${asset.src}`, import.meta.url));
    const blobHash = createHash('sha1').update(`blob ${original.length}\0`).update(original).digest('hex');
    assert.equal(blobHash, asset.sha, asset.original);
    assert.deepEqual(built, original, asset.src);
    assert.equal(original.subarray(0, 2).toString('hex'), 'ffd8', asset.src);
  }
  const projectData = await readFile(new URL('../app/portfolio-data.json', import.meta.url));
  assert.equal(createHash('sha1').update(`blob ${projectData.length}\0`).update(projectData).digest('hex'), 'fc15379dc3fbca6e76280b6b06063b3cdd9e1bef');
});

test('category links reach POS, the old URL redirects and unknown projects remain 404', async () => {
  const category = await render('/work/software-development');
  const html = await category.text();
  assert.equal((html.match(/href="\/work\/software-development\/pos-system"/g) ?? []).length, 2);
  const legacy = await render('/pos_system.html');
  assert.equal(legacy.status, 308);
  assert.equal(new URL(legacy.headers.get('location'), 'https://preview.example').pathname, path);
  const missing = await render('/work/software-development/missing-project');
  assert.equal(missing.status, 404);
});

test('POS has canonical metadata, a connected SoftwareSourceCode entity and breadcrumbs', async () => {
  const html = await (await render(path)).text();
  assert.ok(html.includes('<title>POS System Software Engineering Case Study | Rakindu Fernando</title>'));
  assert.ok(html.includes(`rel="canonical" href="${config.url + path}"`));
  assert.ok(html.includes(`property="og:url" content="${config.url + path}"`));
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  const graph = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap(match => JSON.parse(match[1])['@graph']);
  const work = graph.find(item => item['@type'] === 'SoftwareSourceCode');
  assert.equal(work.identifier, 'project-09');
  assert.equal(work.description, projects.find(project => project.id === 'project-09').description);
  assert.equal(work.image.length, 9);
  assert.equal(work.programmingLanguage, 'Java');
  assert.deepEqual(graph.find(item => item['@type'] === 'BreadcrumbList').itemListElement.map(item => item.item), ['/', '/work/software-development', path].map(route => config.url + route));
});
