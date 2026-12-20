import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { default as worker } from '../dist/server/index.js';

const projects = JSON.parse(await readFile(new URL('../app/portfolio-data.json', import.meta.url), 'utf8'));
const categories = [
  ['ui-ux-design', 'UI/UX Design', 'UI UX Design'],
  ['software-development', 'Software Development', 'Software Development'],
  ['graphic-design', 'Graphic Design', 'Graphic Design'],
  ['videography', 'Videography', 'Videography'],
  ['photography', 'Photography', 'Photography'],
];
const env = { ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
const render = (path) => worker.fetch(new Request(`http://localhost${path}`, { headers: { accept: 'text/html' } }), env, ctx);
const decode = (text) => text.replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>');

test('homepage is a category gateway without individual project entries', async () => {
  const response = await render('/');
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<span class="sr-only">RAKINDU FERNANDO<\/span>/, 'the real name is available before JavaScript');
  assert.match(html, /class="hero-name-visual" aria-hidden="true"/, 'scrambled characters are not announced');
  for (const [slug] of categories) assert.ok(html.includes(`href="/work/${slug}"`), slug);
  assert.equal((html.match(/class="category-portal /g) ?? []).length, categories.length);
  assert.doesNotMatch(html, /class="project-grid"|aria-label="Filter projects"|id="project-\d+"/);
  assert.ok(html.replaceAll("<!-- -->", "").includes(`${projects.length} projects`));
});

for (const [slug, value, title] of categories) {
  test(`${slug} renders precisely its own complete collection and metadata`, async () => {
    const response = await render(`/work/${slug}`);
    assert.equal(response.status, 200);
    const html = decode(await response.text());
    const found = [...html.matchAll(/<article[^>]+id="(project-\d+)"/g)].map((match) => match[1]);
    const expected = projects.filter((project) => project.category === value);
    assert.deepEqual(found, expected.map((project) => project.id));
    if (slug !== 'graphic-design') {
      assert.doesNotMatch(html, /class="featured-phone"|social-screen\.svg/);
      assert.match(html, /class="category-hero-image hero-reveal"/);
    }
    assert.ok(html.includes(`<title>${title} | Rakindu Fernando</title>`));
    assert.ok(html.includes('name="description"'));
    for (const project of expected) {
      assert.ok(html.includes(project.title), project.title);
      assert.ok(html.includes(project.description), `${project.id} description`);
      assert.ok(html.includes(project.images[0]), `${project.id} image`);
    }
  });
}

test('Graphic Design features the Avurudu poster above the collection and lists it first', async () => {
  const html = decode(await (await render('/work/graphic-design')).text());
  const hero = html.match(/<section id="category-top"[^>]*>(.*?)<\/section>/s)?.[1] ?? '';
  const phone = hero.match(/<button[^>]*class="featured-phone"[^>]*>.*?<\/button>/s)?.[0] ?? '';
  assert.doesNotMatch(hero, /<p |I design posters|For an Avurudu invitation/);
  assert.match(html, /class="webgl-scene"/, 'the portfolio background is present');
  assert.match(phone, /aria-keyshortcuts="ArrowUp ArrowDown"/);
  assert.match(phone, /aria-haspopup="dialog" aria-label="Open featured poster, SAS Creative Avurudu 2026 Poster"/);
  assert.match(phone, /<img[^>]*src="\/media\/projects\/sas-creative-avurudu-2026\.webp"/);
  assert.match(phone, /<img[^>]*src="\/media\/graphic-design\/social-screen\.svg"/);
  assert.doesNotMatch(hero, /<canvas/, 'the initial render includes a usable static phone without WebGL');
  assert.deepEqual(await readFile('dist/client/media/projects/sas-creative-avurudu-2026.webp'),
    await readFile('public/media/projects/sas-creative-avurudu-2026.webp'), 'the deployed poster preserves the source bytes');
  assert.equal(html.match(/<article[^>]+id="(project-\d+)"/)?.[1], 'project-28');
});

test('invalid categories and nonexistent pages return HTTP 404', async () => {
  for (const path of ['/work/invalid-category', '/work/UI-UX-Design', '/missing-page']) {
    const response = await render(path);
    assert.equal(response.status, 404, path);
    assert.ok((await response.text()).includes('Back to Work'));
  }
});

test('all projects retain unique IDs, valid categories and local images', async () => {
  assert.equal(projects.length, 37);
  assert.equal(new Set(projects.map((project) => project.id)).size, projects.length);
  for (const project of projects) {
    assert.ok(categories.some(([,value]) => value === project.category));
    assert.ok(project.images.length > 0);
    assert.equal(project.sourceImages.length, project.images.length);
    for (const image of project.images) await access(resolve('public', `.${image}`));
    if (project.href) assert.equal(new URL(project.href).protocol, 'https:');
  }
});
