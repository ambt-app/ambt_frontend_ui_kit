/**
 * Стражи стилей компонентов (ADR-026).
 *
 * 1. Словарь: в стилях компонентов (src/core/<C>/styles.scss) допустимы только
 *    токены tokens.css и 4 отзывчивые переменные каркаса. var() на снесённое имя CSS не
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

/**
 * Словарь не рукописный: имена берутся из сгенерированного tokens.css (токены
 * осей) и layout.scss (отзывчивые переменные каркаса). Рукописная копия при
 * переименовании токена в data.ts оставалась бы зелёной со старым именем — и
 * var() на снесённое имя снова ломался бы молча.
 */
const definitionsIn = (path) => {
  const names = new Set();
  for (const match of readFileSync(join(ROOT, path), 'utf8').matchAll(/--([a-zA-Z0-9-]+)\s*:/g)) {
    names.add(match[1]);
  }

  return names;
};

const DICTIONARY = new Set([
  ...definitionsIn('src/styles/tokens.css'),
  ...definitionsIn('src/styles/layout.scss'),
]);
if (DICTIONARY.size === 0) {
  console.error('styles-check: словарь пуст — tokens.css/layout.scss не прочитались');
  process.exit(1);
}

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
  '.storybook/canvas.css',
]) {
  targets.push(join(ROOT, extra));
}

// Стори — тоже поверхность словаря: инлайн-стили витрины ловятся тем же
// сканом var(), иначе мёртвая переменная живёт до ручной приёмки (динамика
// вида var(--${name}) под шаблон имени не попадает и не даёт ложных срабатываний).
for (const entry of readdirSync(join(ROOT, 'src'), { recursive: true })) {
  if (/\.stories\.(ts|tsx)$/.test(entry)) {
    targets.push(join(ROOT, 'src', entry));
  }
}

const failures = [];
for (const file of targets) {
  const content = readFileSync(file, 'utf8');
  const rel = file.slice(ROOT.length);
  const lineAt = (index) => content.slice(0, index).split('\n').length;

  // var() проверяется по содержимому целиком: CSS разрешает пробелы и переносы
  // внутри скобок, и построчный regex без \s* такие формы молча пропускал.
  for (const match of content.matchAll(/var\(\s*--([a-zA-Z0-9-]+)\s*([,)])/g)) {
    const at = `${rel}:${lineAt(match.index)}`;

    if (!DICTIONARY.has(match[1])) {
      failures.push(`${at}: var(--${match[1]}) вне словаря ${DICTIONARY.size} имён`);
    }
    if (match[2] === ',') {
      failures.push(`${at}: фолбэк у var(--${match[1]}) — маскирует мёртвую переменную`);
    }
  }

  content.split('\n').forEach((line, index) => {
    const at = `${rel}:${index + 1}`;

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
