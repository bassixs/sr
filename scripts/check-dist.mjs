import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const distDir = resolve(root, 'dist');

const innerRoutes = [
  '/about',
  '/treatment',
  '/procedures',
  '/doctors',
  '/stay',
  '/prepare',
  '/prices',
  '/official',
  '/news',
  '/contacts',
  '/privacy',
  '/accessibility',
  '/quality',
  '/anti-corruption',
];

const allRoutes = ['/', ...innerRoutes];
const seenTitles = new Set();
const seenDescriptions = new Set();

function extractTagContent(html, pattern, label) {
  const match = html.match(pattern);
  assert.ok(match, `Missing ${label}`);
  return match[1];
}

function visibleTextLength(rootInnerHtml) {
  return rootInnerHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim().length;
}

for (const routePath of allRoutes) {
  const relFile = routePath === '/' ? 'index.html' : `${routePath.slice(1)}/index.html`;
  const filePath = resolve(distDir, relFile);
  assert.ok(existsSync(filePath), `Missing prerendered HTML: dist/${relFile}`);

  const html = readFileSync(filePath, 'utf8');
  const titleMatches = html.match(/<title>([\s\S]*?)<\/title>/g) ?? [];
  assert.equal(titleMatches.length, 1, `Expected 1 <title> in ${relFile}`);
  const title = extractTagContent(html, /<title>([\s\S]*?)<\/title>/, `<title> in ${relFile}`).trim();
  assert.ok(title.length > 10, `Empty/short <title> in ${relFile}`);
  assert.ok(!seenTitles.has(title), `Duplicate <title> "${title}" on ${routePath}`);
  seenTitles.add(title);

  const desc = extractTagContent(
    html,
    /<meta\s+name="description"\s+content="([^"]*)"\s*\/?>/,
    `description in ${relFile}`,
  ).trim();
  assert.ok(desc.length > 30, `Short description in ${relFile}`);
  assert.ok(!seenDescriptions.has(desc), `Duplicate description "${desc}" on ${routePath}`);
  seenDescriptions.add(desc);

  const expectedCanonical = routePath === '/' ? 'https://star40.ru/' : `https://star40.ru${routePath}`;
  const canonicalMatches = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]*)"\s*\/?>/g)];
  assert.equal(canonicalMatches.length, 1, `Expected 1 canonical in ${relFile}`);
  assert.equal(canonicalMatches[0][1], expectedCanonical, `Wrong canonical in ${relFile}`);

  const ogUrl = extractTagContent(
    html,
    /<meta\s+property="og:url"\s+content="([^"]*)"\s*\/?>/,
    `og:url in ${relFile}`,
  );
  assert.equal(ogUrl, expectedCanonical, `Wrong og:url in ${relFile}`);

  assert.ok(html.includes('"@type":"MedicalOrganization"'), `Missing MedicalOrganization JSON-LD in ${relFile}`);
  assert.ok(html.includes('"@type":"WebSite"'), `Missing WebSite JSON-LD in ${relFile}`);
  assert.ok(html.includes('"@type":"WebPage"'), `Missing WebPage JSON-LD in ${relFile}`);
  assert.ok(html.includes('Л041-01158-40/00355687'), `Missing confirmed license in MedicalOrganization JSON-LD in ${relFile}`);
  if (routePath !== '/') {
    assert.ok(html.includes('"@type":"BreadcrumbList"'), `Missing BreadcrumbList JSON-LD in ${relFile}`);
  } else {
    assert.ok(!html.includes('"@type":"BreadcrumbList"'), 'Root / should not emit BreadcrumbList');
    assert.ok(!html.includes('>0+<'), 'Home stats must not prerender 0+');
  }

  const rootMatch = html.match(/<div id="root" data-build-date="(\d{4}-\d{2}-\d{2})">([\s\S]*)<\/div>\s*<\/body>/);
  assert.ok(rootMatch, `Missing non-empty prerendered #root with data-build-date in ${relFile}`);
  const rootInner = rootMatch[2];
  assert.ok(rootInner.includes('<h1'), `Missing <h1> inside prerendered #root in ${relFile}`);
  assert.ok(
    visibleTextLength(rootInner) > 500,
    `Too little visible text inside prerendered #root in ${relFile}`,
  );

  // Навигационные блоки не должны содержать <button>
  for (const cls of ['hero-actions', 'task-link-grid', 'legal-links', 'contact-link-grid']) {
    const idx = rootInner.indexOf(`class="${cls}"`);
    if (idx !== -1) {
      const slice = rootInner.slice(idx, idx + 1500);
      assert.ok(!slice.includes('<button'), `Navigation block .${cls} in ${relFile} must use <a> instead of <button>`);
    }
  }

  // Проверка наличия всех локальных /assets/... в dist
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g)) {
    assert.ok(existsSync(resolve(distDir, match[1].slice(1))), `Missing asset ${match[1]} referenced by ${relFile}`);
  }
}

// Проверка 404.html
const notFoundPath = resolve(distDir, '404.html');
assert.ok(existsSync(notFoundPath), 'Missing dist/404.html');
const notFoundHtml = readFileSync(notFoundPath, 'utf8');
assert.ok(notFoundHtml.includes('<meta name="robots" content="noindex"'), 'dist/404.html must include noindex');
assert.ok(!notFoundHtml.includes('rel="canonical"'), 'dist/404.html must not include canonical');
assert.ok(!notFoundHtml.includes('"@type":"WebPage"'), 'dist/404.html must not include WebPage JSON-LD');
assert.ok(notFoundHtml.includes('Такой страницы пока нет'), 'dist/404.html must include prerendered 404 content');
assert.ok(!notFoundHtml.includes('<button class="button button-primary"'), 'dist/404.html CTA must use <a>');

// Проверка robots.txt в dist
const robotsPath = resolve(distDir, 'robots.txt');
assert.ok(existsSync(robotsPath), 'Missing dist/robots.txt');
const robotsTxt = readFileSync(robotsPath, 'utf8');
assert.ok(robotsTxt.includes('Clean-param:'), 'dist/robots.txt must include Yandex Clean-param');
assert.ok(robotsTxt.includes('Sitemap: https://star40.ru/sitemap.xml'), 'dist/robots.txt must include Sitemap');

console.log(`Проверка dist SSG пройдена: ${allRoutes.length} маршрутов + 404.html + robots.txt`);
