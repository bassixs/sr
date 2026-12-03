import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const distDir = resolve(root, 'dist');
const ssrOutDir = resolve(root, '.ssr-tmp');

function escapeHtmlAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function escapeHtmlText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function serializeJsonLd(data) {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

function getVerificationMetaTags() {
  const tags = [];
  const tokenPattern = /^[A-Za-z0-9._-]{4,128}$/;

  const yandexToken = (process.env.VITE_YANDEX_VERIFICATION ?? '').trim();
  if (yandexToken) {
    if (!tokenPattern.test(yandexToken)) {
      throw new Error('Invalid VITE_YANDEX_VERIFICATION format');
    }
    tags.push(`<meta name="yandex-verification" content="${escapeHtmlAttr(yandexToken)}" />`);
  }

  const googleToken = (process.env.VITE_GOOGLE_VERIFICATION ?? '').trim();
  if (googleToken) {
    if (!tokenPattern.test(googleToken)) {
      throw new Error('Invalid VITE_GOOGLE_VERIFICATION format');
    }
    tags.push(`<meta name="google-site-verification" content="${escapeHtmlAttr(googleToken)}" />`);
  }

  return tags.join('\n    ');
}

function replaceOrThrow(html, pattern, replacement, label) {
  if (!pattern.test(html)) {
    throw new Error(`Template marker not found: ${label}`);
  }
  return html.replace(pattern, replacement);
}

function verifyRenderedAssets(html, routeLabel) {
  const refs = new Set();
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g)) {
    refs.add(match[1]);
  }
  for (const match of html.matchAll(/url\((?:&quot;|"|')?(\/assets\/[^)"'?#]+)(?:&quot;|"|')?\)/g)) {
    refs.add(match[1]);
  }
  for (const assetPath of refs) {
    const filePath = resolve(distDir, assetPath.slice(1));
    if (!existsSync(filePath)) {
      throw new Error(`Missing Vite asset "${assetPath}" referenced on route "${routeLabel}"`);
    }
  }
}

function renderDocument(templateHtml, routePath, renderRoute, buildDateKey, verificationTags) {
  const {
    html: appHtml,
    meta,
    organizationJsonLd,
    websiteJsonLd,
    webPageJsonLd,
    breadcrumbJsonLd,
  } = renderRoute(routePath, buildDateKey);
  const titleText = escapeHtmlText(meta.title);
  const descAttr = escapeHtmlAttr(meta.description);
  const canonicalAttr = escapeHtmlAttr(meta.canonicalUrl);

  let doc = templateHtml;
  doc = replaceOrThrow(doc, /<title>[\s\S]*?<\/title>/, () => `<title>${titleText}</title>`, '<title>');
  doc = replaceOrThrow(
    doc,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    () => `<meta name="description" content="${descAttr}" />`,
    'meta[name="description"]',
  );
  doc = replaceOrThrow(
    doc,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    () => `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    'meta[property="og:title"]',
  );
  doc = replaceOrThrow(
    doc,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    () => `<meta property="og:description" content="${descAttr}" />`,
    'meta[property="og:description"]',
  );
  doc = replaceOrThrow(
    doc,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    () => `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    'meta[name="twitter:title"]',
  );
  doc = replaceOrThrow(
    doc,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
    () => `<meta name="twitter:description" content="${descAttr}" />`,
    'meta[name="twitter:description"]',
  );
  doc = replaceOrThrow(
    doc,
    /<script\s+type="application\/ld\+json"\s+data-seo-org="1">[\s\S]*?<\/script>/,
    () => `<script type="application/ld+json" data-seo-org="1">\n      ${serializeJsonLd(organizationJsonLd)}\n    </script>`,
    'MedicalOrganization JSON-LD',
  );
  doc = replaceOrThrow(
    doc,
    /<script\s+type="application\/ld\+json"\s+data-seo-website="1">[\s\S]*?<\/script>/,
    () => `<script type="application/ld+json" data-seo-website="1">\n      ${serializeJsonLd(websiteJsonLd)}\n    </script>`,
    'WebSite JSON-LD',
  );

  if (meta.isNotFound) {
    doc = replaceOrThrow(doc, /\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, () => '', 'link[rel="canonical"]');
    doc = replaceOrThrow(doc, /\s*<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/, () => '', 'meta[property="og:url"]');
    doc = replaceOrThrow(
      doc,
      /\s*<script\s+type="application\/ld\+json"\s+data-seo-webpage="1">[\s\S]*?<\/script>/,
      () => '',
      'WebPage JSON-LD',
    );
  } else {
    doc = replaceOrThrow(
      doc,
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      () => `<link rel="canonical" href="${canonicalAttr}" />`,
      'link[rel="canonical"]',
    );
    doc = replaceOrThrow(
      doc,
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      () => `<meta property="og:url" content="${canonicalAttr}" />`,
      'meta[property="og:url"]',
    );
    doc = replaceOrThrow(
      doc,
      /<script\s+type="application\/ld\+json"\s+data-seo-webpage="1">[\s\S]*?<\/script>/,
      () => `<script type="application/ld+json" data-seo-webpage="1">\n      ${serializeJsonLd(webPageJsonLd)}\n    </script>`,
      'WebPage JSON-LD',
    );
  }

  const headAdditions = [];
  if (meta.isNotFound) {
    headAdditions.push('<meta name="robots" content="noindex" />');
  }
  if (verificationTags) {
    headAdditions.push(verificationTags);
  }
  if (breadcrumbJsonLd) {
    headAdditions.push(`<script type="application/ld+json" data-seo-breadcrumbs="1">${serializeJsonLd(breadcrumbJsonLd)}</script>`);
  }
  if (headAdditions.length > 0) {
    doc = replaceOrThrow(
      doc,
      /<\/head>/,
      () => `    ${headAdditions.join('\n    ')}\n  </head>`,
      '</head>',
    );
  }

  doc = replaceOrThrow(
    doc,
    /<div id="root"><\/div>/,
    () => `<div id="root" data-build-date="${escapeHtmlAttr(buildDateKey)}">${appHtml}</div>`,
    '<div id="root"></div>',
  );

  verifyRenderedAssets(doc, routePath);
  return doc;
}

rmSync(ssrOutDir, { recursive: true, force: true });

try {
  execFileSync(
    process.execPath,
    [resolve(root, 'node_modules/vite/bin/vite.js'), 'build', '--ssr', 'src/entry-server.tsx', '--outDir', '.ssr-tmp'],
    { stdio: 'inherit', env: process.env },
  );

  const ssrEntryUrl = pathToFileURL(resolve(ssrOutDir, 'entry-server.js')).href;
  const { PRERENDER_ROUTES, getMoscowDateKey, renderRoute } = await import(ssrEntryUrl);

  const templatePath = resolve(distDir, 'index.html');
  const templateHtml = readFileSync(templatePath, 'utf8');
  const requestedBuildDate = (process.env.STAR40_BUILD_DATE ?? '').trim();
  if (requestedBuildDate && !/^\d{4}-\d{2}-\d{2}$/.test(requestedBuildDate)) {
    throw new Error('Invalid STAR40_BUILD_DATE format (expected YYYY-MM-DD)');
  }
  const buildDateKey = requestedBuildDate || getMoscowDateKey();
  const verificationTags = getVerificationMetaTags();

  for (const routePath of PRERENDER_ROUTES) {
    const rendered = renderDocument(templateHtml, routePath, renderRoute, buildDateKey, verificationTags);
    const outPath = routePath === '/' ? templatePath : resolve(distDir, routePath.slice(1), 'index.html');
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, rendered, 'utf8');
  }

  const notFoundRendered = renderDocument(templateHtml, '/404', renderRoute, buildDateKey, verificationTags);
  writeFileSync(resolve(distDir, '404.html'), notFoundRendered, 'utf8');

  console.log(`SSG prerender complete: ${PRERENDER_ROUTES.length} routes + 404.html (buildDate=${buildDateKey})`);
} finally {
  rmSync(ssrOutDir, { recursive: true, force: true });
}
