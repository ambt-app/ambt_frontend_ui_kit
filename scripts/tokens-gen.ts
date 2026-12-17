/**
 * Генератор токенного слоя: `src/core/Appearance/model/data.ts` → `src/styles/tokens.css`.
 *
 * Запуск — `pnpm tokens:gen`, сверка — `pnpm tokens:check` (в CI и pre-commit),
 * ровно как у иконок: результат коммитится, дрейф ловится диффом.
 *
 * Тридцать восемь блоков руками не живут: первая же правка дизайна разъедется
 * молча, а увидеть это можно только глазами на всех двадцати четырёх
 * сочетаниях (ADR-026, решение 3).
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ACC_SOFT_PERCENT,
  APPEARANCE_STYLE_ORDER,
  APPEARANCE_STYLES,
  WARN_BG_PERCENT,
} from '../src/core/Appearance/model/data.ts';
import type {
  AppearanceForm,
  AppearanceHoverSet,
  AppearanceMode,
  AppearanceScheme,
  AppearanceStyle,
} from '../src/core/Appearance/model/types.ts';
import { resolveSchemeColors } from '../src/core/Appearance/utils/resolveSchemeColors.ts';

const OUT = fileURLToPath(new URL('../src/styles/tokens.css', import.meta.url));

const MODES: AppearanceMode[] = ['light', 'dark'];
const SCHEMES: AppearanceScheme[] = [0, 1, 2];

/** Дефолтная комбинация: её значения целиком лежат в `:root` (ADR-026, решение 1). */
const DEFAULT_STYLE: AppearanceStyle = 'tool';
const DEFAULT_SCHEME: AppearanceScheme = 0;
const DEFAULT_MODE: AppearanceMode = 'light';

/**
 * Канонический порядок токенов в блоке. Задан явно, а не выведен из объекта:
 * `resolveSchemeColors` дописывает подставленные фолбэки в конец, поэтому у
 * блоков со сработавшим `bgS` порядок отличался бы от остальных — и правка
 * данных давала бы дифф в местах, где значения не менялись.
 */
const COLOR_ORDER = [
  'bg',
  'bgS',
  'surface',
  'sfDD',
  'sfM',
  'sheet',
  's2',
  'ink',
  'sub',
  'line',
  'accent',
  'accT',
  'accInk',
  'errInk',
  'ok',
  'warn',
  'err',
  'tex',
] as const;
const FORM_ORDER = [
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
  'chT',
  'chO',
  'chBf',
  'chTr',
  'bf',
  'bfDD',
  'mAnim',
  'mSheet',
  'scrimBf',
  'oAnim',
  'ovOut',
  'sbW',
  'sbB',
] as const satisfies readonly (keyof AppearanceForm)[];
const SHADOW_ORDER = ['sh', 'shS', 'shI'] as const;
// Ховер-токены, зависящие от режима, — в тех же блоках, что и тени.
const HOVER_ORDER = [
  'chSh',
  'chBg',
  'chBr',
] as const satisfies readonly (keyof AppearanceHoverSet)[];

/**
 * Страж полноты порядка. Генератор ходит по массиву, а не по ключам объекта:
 * поле, добавленное в `types.ts` и `data.ts`, но забытое в `*_ORDER`, иначе
 * исчезает молча — дифф в `tokens.css` нулевой, и `tokens:check`, тесты токенов
 * и `styles:check` все зелёные. Расхождение видно только здесь, поэтому здесь
 * оно и падает — с именем потерянного токена.
 *
 * `satisfies` у `FORM_ORDER` ловит обратную ошибку: имя, которого в форме нет.
 * Одно без другого не закрывает ни одну из двух сторон.
 */
const declarations = (order: readonly string[], values: Record<string, string>): string => {
  const missing = Object.keys(values).filter((name) => !order.includes(name));
  if (missing.length > 0) {
    throw new Error(`tokens-gen: порядок не перечисляет токены: ${missing.join(', ')}`);
  }
  return order.map((name) => `  --${name}: ${values[name]};`).join('\n');
};

const rule = (selector: string, body: string): string => `${selector} {\n${body}\n}`;

const colorsOf = (style: AppearanceStyle, scheme: AppearanceScheme, mode: AppearanceMode) =>
  resolveSchemeColors(style, scheme, mode) as unknown as Record<string, string>;

const formOf = (style: AppearanceStyle) =>
  APPEARANCE_STYLES[style].form as unknown as Record<string, string>;

const shadowsOf = (style: AppearanceStyle, mode: AppearanceMode) =>
  APPEARANCE_STYLES[style].shadows[mode] as unknown as Record<string, string>;

const hoverOf = (style: AppearanceStyle, mode: AppearanceMode) =>
  APPEARANCE_STYLES[style].hover[mode] as unknown as Record<string, string>;

/**
 * Производные токены: формула одна на все сочетания, слагаемые — токены осей.
 * Стоят в `:root`, а не в каждом блоке: перекрытия осей — тоже на `:root`
 * (`:root[data-…]`), и `var()` считается по ним на том же элементе.
 *
 * `warnBg` и `warnLine` — подложка и рамка помехи (ADR-079, NF-18): карточка
 * доски, строка шторки.
 *
 * `accSoft` — лёгкая подложка из акцента (K-58, AMBT-557): фон своего сообщения в
 * ленте чата. Непрозрачной подложки из акцента в ките не было: `--s2` нейтральный,
 * а прозрачная смесь не держит контраст подписи.
 */
const warnBg = (mode: AppearanceMode): string =>
  `color-mix(in srgb, var(--warn) ${WARN_BG_PERCENT[mode]}%, var(--surface))`;

const DERIVED: Record<string, string> = {
  warnBg: warnBg('light'),
  warnLine: 'color-mix(in srgb, var(--warn) 50%, var(--line))',
  accSoft: `color-mix(in srgb, var(--accent) ${ACC_SOFT_PERCENT}%, var(--surface))`,
};

const blocks: string[] = [];

// Полный набор значений по умолчанию. Документ без атрибутов вовсе — первый визит
// до записи, упавший инлайн-скрипт, отключённый JS — рисуется дефолтной
// комбинацией, а не голым.
blocks.push(
  rule(
    ':root',
    [
      declarations(COLOR_ORDER, colorsOf(DEFAULT_STYLE, DEFAULT_SCHEME, DEFAULT_MODE)),
      declarations(FORM_ORDER, formOf(DEFAULT_STYLE)),
      declarations(SHADOW_ORDER, shadowsOf(DEFAULT_STYLE, DEFAULT_MODE)),
      declarations(HOVER_ORDER, hoverOf(DEFAULT_STYLE, DEFAULT_MODE)),
      declarations(Object.keys(DERIVED), DERIVED),
      '  color-scheme: light;',
    ].join('\n'),
  ),
);

// Доля --warn в тёмном режиме своя (WARN_BG_PERCENT).
// `color-scheme` — не токен, а спутник режима: по нему браузер красит нативные
// контролы и скроллбары. Светлый уже стоит в `:root`, перекрывать нужно только тёмный.
blocks.push(
  rule(':root[data-mode="dark"]', `  --warnBg: ${warnBg('dark')};\n  color-scheme: dark;`),
);

// Форма зависит только от стилистики — четыре блока вместо двадцати четырёх.
for (const style of APPEARANCE_STYLE_ORDER) {
  blocks.push(rule(`:root[data-style="${style}"]`, declarations(FORM_ORDER, formOf(style))));
}

// Тени — тоже форма, но зависят и от режима. Тем же блоком едут три ховер-токена
// (`chSh`/`chBg`/`chBr`): у них та же зависимость, и отдельный селектор с тем же
// весом добавил бы восемь правил, ничего не разделив.
for (const style of APPEARANCE_STYLE_ORDER) {
  for (const mode of MODES) {
    blocks.push(
      rule(
        `:root[data-style="${style}"][data-mode="${mode}"]`,
        [
          declarations(SHADOW_ORDER, shadowsOf(style, mode)),
          declarations(HOVER_ORDER, hoverOf(style, mode)),
        ].join('\n'),
      ),
    );
  }
}

// Цвет: двадцать четыре блока с ЗАПЕЧЁННЫМ слиянием схем. Частичность схем 1–2 —
// свойство исходных данных; оставь мы её в CSS, правильность блока зависела бы от
// порядка правил в файле, то есть от того, в каком порядке отработал генератор
// (ADR-026, решение 2).
for (const style of APPEARANCE_STYLE_ORDER) {
  for (const scheme of SCHEMES) {
    for (const mode of MODES) {
      blocks.push(
        rule(
          `:root[data-style="${style}"][data-scheme="${scheme}"][data-mode="${mode}"]`,
          declarations(COLOR_ORDER, colorsOf(style, scheme, mode)),
        ),
      );
    }
  }
}

const header = `/*
 * СГЕНЕРИРОВАНО — не редактировать руками.
 *
 * Источник: src/core/Appearance/model/data.ts
 * Команда:   pnpm tokens:gen (сверка — pnpm tokens:check)
 *
 * Оси оформления (ADR-026): стилистика × цветовая схема × режим. Префикс :root у
 * перекрытий не украшение: голый [data-style] весит столько же, сколько сам :root,
 * и при равной специфичности побеждал бы порядок правил в файле.
 */`;

writeFileSync(OUT, `${header}\n\n${blocks.join('\n\n')}\n`);

// Форматируем тем же биомом, что и остальной репозиторий: иначе `pnpm lint`
// ругался бы на сгенерированный файл, а `tokens:check` спотыкался о формат,
// а не о содержание (так же устроен `icons:gen`).
execFileSync('pnpm', ['exec', 'biome', 'check', '--write', '--no-errors-on-unmatched', OUT], {
  stdio: 'inherit',
});

console.log(`tokens.css: ${blocks.length} блоков`);
