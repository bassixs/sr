import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import ts from 'typescript';
import * as scheduleModule from '../src/schedule.ts';

const root = process.cwd();

function loadContentModule() {
  const sourcePath = resolve(root, 'src/content.ts');
  const source = readFileSync(sourcePath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: sourcePath,
  });

  const localRequire = createRequire(sourcePath);
  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', '__filename', '__dirname', compiled.outputText);
  fn(
    mod.exports,
    (id) => (id === './schedule' ? scheduleModule : localRequire(id)),
    mod,
    sourcePath,
    resolve(root, 'src'),
  );
  return mod.exports;
}

const content = loadContentModule();
const { getMoscowDateKey, getActiveScheduleRows, getMsUntilNextMoscowMidnight } = scheduleModule;
const { schedule2027, schedule2026, currentPricelist, getOfficialDocuments } = content;

// 1. Проверка расчёта даты в Europe/Moscow на критических границах суток (UTC+3)
assert.equal(getMoscowDateKey(new Date('2026-11-29T19:00:00Z')), '2026-11-29');
assert.equal(getMoscowDateKey(new Date('2026-12-09T20:59:59Z')), '2026-12-09');
assert.equal(getMoscowDateKey(new Date('2026-12-09T21:00:00Z')), '2026-12-10');
assert.equal(getMoscowDateKey(new Date('2026-12-27T20:59:59Z')), '2026-12-27');
assert.equal(getMoscowDateKey(new Date('2026-12-27T21:00:00Z')), '2026-12-28');
assert.equal(getMoscowDateKey(new Date('2027-01-01T00:00:00+03:00')), '2027-01-01');

// Проверка миллисекунд до следующей полуночи по Москве (за 1 сек до 00:00 МСК)
const nearMidnightDelay = getMsUntilNextMoscowMidnight(new Date('2026-12-09T20:59:59Z'));
assert.ok(nearMidnightDelay >= 1000 && nearMidnightDelay <= 3000, `Unexpected delay: ${nearMidnightDelay}`);

// 2. Граничные даты для переходного блока 2026 года и переключения карточки в /official
const nov29Key = getMoscowDateKey(new Date('2026-11-29T12:00:00+03:00'));
const rowsNov29 = getActiveScheduleRows(schedule2026.rows, nov29Key);
assert.equal(rowsNov29.length, 2);
assert.deepEqual(
  rowsNov29.map((r) => r.period),
  ['26.11 – 09.12.2026', '14.12 – 27.12.2026'],
);

const dec09EndKey = getMoscowDateKey(new Date('2026-12-09T23:59:59+03:00'));
assert.equal(getActiveScheduleRows(schedule2026.rows, dec09EndKey).length, 2);

const dec10StartKey = getMoscowDateKey(new Date('2026-12-10T00:00:00+03:00'));
const rowsDec10 = getActiveScheduleRows(schedule2026.rows, dec10StartKey);
assert.equal(rowsDec10.length, 1);
assert.equal(rowsDec10[0].period, '14.12 – 27.12.2026');

const dec27EndKey = getMoscowDateKey(new Date('2026-12-27T23:59:59+03:00'));
assert.equal(getActiveScheduleRows(schedule2026.rows, dec27EndKey).length, 1);
assert.ok(
  getOfficialDocuments(dec27EndKey).some((doc) => doc.title === 'График заездов 2026 (до 27.12.2026)' && doc.href === '/docs/grafik-zaezdov-2026.pdf'),
);

const dec28StartKey = getMoscowDateKey(new Date('2026-12-28T00:00:00+03:00'));
assert.equal(getActiveScheduleRows(schedule2026.rows, dec28StartKey).length, 0);
const docsDec28 = getOfficialDocuments(dec28StartKey);
assert.ok(docsDec28.some((doc) => doc.title === 'График заездов 2027' && doc.href === '/docs/grafik-zaezdov-2027.pdf'));
assert.ok(docsDec28.some((doc) => doc.title === 'График заездов 2026 (архив)' && doc.href === '/docs/grafik-zaezdov-2026.pdf'));

const jan01StartKey = getMoscowDateKey(new Date('2027-01-01T00:00:00+03:00'));
assert.equal(getActiveScheduleRows(schedule2026.rows, jan01StartKey).length, 0);
assert.ok(
  getOfficialDocuments(jan01StartKey).some((doc) => doc.title === 'График заездов 2026 (архив)' && doc.href === '/docs/grafik-zaezdov-2026.pdf'),
);

// 3. Проверка отсутствия описания опечаток скана и неподтверждённой трактовки СВО в публичных примечаниях
assert.equal(schedule2027.rows.length, 18);
assert.ok(!/опечатк|точк[ау]|квот/i.test(schedule2027.note), 'Public note must not describe scan typos or unconfirmed SVO quota');
assert.ok(!/участников\s+СВО/i.test(schedule2027.note), 'Public note must not assert unconfirmed SVO conditions');
assert.ok(!/29\.11\.2026/.test(schedule2026.transitionNote ?? ''), 'Transition note must not contain hardcoded date');

// 4. Проверка неизменности 63 позиций прейскуранта 2026 года
const totalPriceRows = currentPricelist.groups.reduce((sum, group) => sum + group.rows.length, 0);
assert.equal(currentPricelist.year, '2026');
assert.equal(totalPriceRows, 63);

console.log('Проверка переходного графика (Europe/Moscow) и ограничений контента пройдена');
