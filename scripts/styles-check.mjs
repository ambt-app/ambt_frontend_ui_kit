/**
 * Стражи стилей компонентов (ADR-026).
 *
 * 1. Словарь: в стилях компонентов (src/core/<C>/styles.scss) допустимы только
 *    41 токен осей и 4 отзывчивые переменные каркаса. var() на снесённое имя CSS не
 *    диагностирует — ломается молча, поэтому ловим на CI.
 * 2. Оси: [data-style|scheme|mode] и prefers-color-scheme в стилях компонентов
 *    запрещены — компонент не знает о стилистиках, всё выражают переменные;
 *    иначе появляется второй писатель режима.
 * 3. Фолбэки var(--x, #hex) запрещены: маскируют мёртвую переменную.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const DICTIONARY = new Set([
  'bg',
  'bgS',
  'surface',
  's2',
  'ink',
  'sub',
  'line',
  'accent',
  'accT',
  'accInk',
  'ok',
  'warn',
  'err',
  'tex',
  'fd',
  'fb',
  'fm',
  'fl',
  'flw',
  'fwd',
  'tt',
  'fdx',
  'rc',
  'rb',
  'ri',
  'rr',
  'rp',
  'bw',
  'mw',
  'hx',
  'hy',
  'hcx',
  'hcy',
  'sh',
  'shS',
  'shI',
  'bf',
  'mAnim',
  'oAnim',
  'sbW',
  'sbB',
  'colW',
  'ddL',
  'ddR',
  'ovL',
]);

const targets = [];
const coreDir = join(ROOT, 'src/core');
for (const entry of readdirSync(coreDir)) {
  const candidate = join(coreDir, entry, 'styles.scss');
  try {
    statSync(candidate);
    targets.push(candidate);
  } catch {
    /* у утилитных модулей стилей нет */
  }
}
for (const extra of [
  'src/styles/fonts.scss',
  'src/styles/layout.scss',
  'src/styles/animations.scss',
  'src/styles/scrollbars.scss',
]) {
  targets.push(join(ROOT, extra));
}

const failures = [];
for (const file of targets) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, index) => {
    const at = `${file.slice(ROOT.length)}:${index + 1}`;

    for (const match of line.matchAll(/var\(--([a-zA-Z0-9-]+)([,)])/g)) {
      if (!DICTIONARY.has(match[1])) {
        failures.push(`${at}: var(--${match[1]}) вне словаря 41+4`);
      }
      if (match[2] === ',') {
        failures.push(`${at}: фолбэк у var(--${match[1]}) — маскирует мёртвую переменную`);
      }
    }
    if (/\[data-(style|scheme|mode)/.test(line)) {
      failures.push(`${at}: осевой селектор в стилях компонента`);
    }
    if (/prefers-color-scheme/.test(line)) {
      failures.push(`${at}: prefers-color-scheme — второй писатель режима`);
    }
  });
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`styles-check: чисто (${targets.length} файлов)`);
