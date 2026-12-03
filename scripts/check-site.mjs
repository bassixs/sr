import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const failures = [];

// The RIFF length catches interrupted binary transfers without re-encoding.
// Full decoding is a separate release audit; this is a structural check only.
export function webpStructureError(bytes) {
  if (bytes.length < 12 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    return 'Неверный заголовок WebP';
  }
  const expected = bytes.readUInt32LE(4) + 8;
  return bytes.length === expected ? null : `Неполный WebP: ${bytes.length} байт вместо ${expected}`;
}

const requiredFiles = [
  'public/.htaccess',
  'public/robots.txt',
  'public/sitemap.xml',
  'public/404.html',
  'public/media/gallery/manifest.json',
  'public/docs/preyskurant-2026.pdf',
  'public/docs/grafik-zaezdov-2026.pdf',
  'public/docs/grafik-zaezdov-2027.pdf',
];

for (const file of requiredFiles) {
  if (!existsSync(resolve(root, file))) failures.push(`Отсутствует обязательный файл: ${file}`);
}

const htaccessPath = resolve(root, 'public/.htaccess');
if (existsSync(htaccessPath)) {
  const htBytes = readFileSync(htaccessPath);
  const htText = htBytes.toString('utf8');
  if (htBytes.includes(13)) failures.push('public/.htaccess содержит недопустимые переводы строк CRLF (\\r)');
  if (!htText.includes('RewriteEngine On')) failures.push('public/.htaccess не содержит RewriteEngine On');
  if (!htText.includes('ErrorDocument 404 /404.html')) failures.push('public/.htaccess не содержит ErrorDocument 404 /404.html');
}

const manifestPath = resolve(root, 'public/media/gallery/manifest.json');
if (existsSync(manifestPath)) {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (!Array.isArray(manifest) || manifest.length === 0) failures.push('Манифест фотогалереи пуст');
  for (const category of manifest) {
    for (const image of category.images ?? []) {
      for (const key of ['src', 'thumb']) {
        const relative = String(image[key] ?? '').replace(/^\//, 'public/');
        if (!relative || !existsSync(resolve(root, relative))) {
          failures.push(`Не найден файл галереи: ${image[key]}`);
        } else if (relative.endsWith('.webp')) {
          const error = webpStructureError(readFileSync(resolve(root, relative)));
          if (error) failures.push(`${relative}: ${error}`);
        }
      }
    }
  }
}

const sitemap = readFileSync(resolve(root, 'public/sitemap.xml'), 'utf8');
const expectedRoutes = [
  'https://star40.ru/',
  'https://star40.ru/about',
  'https://star40.ru/treatment',
  'https://star40.ru/procedures',
  'https://star40.ru/doctors',
  'https://star40.ru/stay',
  'https://star40.ru/prepare',
  'https://star40.ru/prices',
  'https://star40.ru/official',
  'https://star40.ru/news',
  'https://star40.ru/contacts',
  'https://star40.ru/privacy',
  'https://star40.ru/accessibility',
  'https://star40.ru/quality',
  'https://star40.ru/anti-corruption',
];

for (const url of expectedRoutes) {
  if (!sitemap.includes(`<loc>${url}</loc>`)) {
    failures.push(`Маршрут отсутствует в sitemap: ${url}`);
  }
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log('Проверка структуры сайта пройдена');
