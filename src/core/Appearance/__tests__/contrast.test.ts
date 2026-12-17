import { describe, expect, it } from 'vitest';
import { backdropStops, contrastRatio, over, type Rgb, tint } from '../../../../test/contrast';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import {
  ACC_SOFT_PERCENT,
  APPEARANCE_SCHEME_COUNT,
  APPEARANCE_STYLE_ORDER,
  APPEARANCE_STYLES,
  WARN_BG_PERCENT,
} from '../model/data';
import type {
  AppearanceColors,
  AppearanceMode,
  AppearanceScheme,
  AppearanceStyle,
} from '../model/types';
import { resolveSchemeColors } from '../utils/resolveSchemeColors';

/**
 * Контраст мелкого текста на каждой подложке кита (ADR-034).
 *
 * WCAG 1.4.3 требует 4.5:1 для текста мельче 18.66px жирным и 24px обычным, а
 * в ките таких почти все: ссылки 11px, мета 12.5px, кнопки 13px. У стеклянных
 * стилистик поверхности полупрозрачны и лежат на градиенте; размытие под ними
 * и тонкую текстуру расчёт не видит, поэтому там порог с запасом — 4.6.
 */
const GLASS_STYLES = new Set<AppearanceStyle>(['frost', 'glass']);
const threshold = (style: AppearanceStyle): number => (GLASS_STYLES.has(style) ? 4.6 : 4.5);

/** Прозрачность тона у баннеров и бейджей: `color-mix(… 12%, transparent)`. */
const TINT_ALPHA = 0.12;

/** Скрим модалки и шторки — `rgb(18 16 13 / 42%)` в `Modal` и `Drawer`. */
const SCRIM: [number, number, number, number] = [18, 16, 13, 0.42];

type Plane = { name: string; color: Rgb };

/** Панель оверлея: `--sfM` поверх страницы, уже затемнённой скримом. */
const overlayOf = (c: AppearanceColors, page: Rgb): Rgb => over(c.sfM, over(SCRIM, page));

/**
 * Заливка интерактивной карточки под курсором и клавиатурным фокусом — `--chBg`
 * у `Card interactive` и плитки `ClickableCard`; ею же потребитель держит
 * выбранную карточку, пока открыто её меню. Она подменяет `--surface`, а не
 * ложится поверх неё, поэтому лежит прямо на странице.
 *
 * У плоских стилистик это `var(--surface)`, у стекла — своя вуаль, и в тёмном
 * режиме она светлее покоя: светлый текст на ней теряет контраст. Другой формы
 * в данных нет; градиент или иная переменная упадут в `over` с «не цвет», а не
 * выпадут из проверки молча.
 */
const hoverSurfaceOf = (
  style: AppearanceStyle,
  mode: AppearanceMode,
  c: AppearanceColors,
): string => {
  const { chBg } = APPEARANCE_STYLES[style].hover[mode];
  return chBg === 'var(--surface)' ? c.surface : chBg;
};

/**
 * Подложки, на которых кит рисует текст: страница, поверхность карточки,
 * вторичная подложка (поле, нейтральная плашка, чип) — и на странице, и внутри
 * поверхности, — панель выпадающего списка, подсветка пункта в ней, панель
 * модалки над скримом и карточка под курсором.
 *
 * Вуали лежат на странице, поэтому у градиента каждая подложка проверяется по
 * каждой его точке — худшая и решает.
 */
const planesOf = (c: AppearanceColors, hover: string, warnBg: number): Plane[] =>
  backdropStops(c.bg).flatMap((page, index) => {
    const surface = over(c.surface, page);
    const dropdown = over(c.sfDD, page);
    const overlay = overlayOf(c, page);
    const hovered = over(hover, page);
    return [
      { name: `bg#${index}`, color: page },
      { name: `surface#${index}`, color: surface },
      { name: `s2#${index}`, color: over(c.s2, page) },
      { name: `s2 на surface#${index}`, color: over(c.s2, surface) },
      // Лист страницы вики (ADR-071, решение 1): текст на --sheet, внутри —
      // поля и плашки на --s2. Лист непрозрачен, страница под ним не важна.
      { name: `sheet#${index}`, color: over(c.sheet, page) },
      { name: `s2 на sheet#${index}`, color: over(c.s2, over(c.sheet, page)) },
      { name: `sfDD#${index}`, color: dropdown },
      // Активная опция `Select` и фокус пункта контекстного `Menu`: --s2 внутри
      // --sfDD. Там стоит мелкий --sub — подсказка пункта меню и опции, счётчик,
      // ключ. У Инея и Линзы --sfDD своя, и `s2 на surface` эту пару не покрывает.
      { name: `s2 на sfDD#${index}`, color: over(c.s2, dropdown) },
      { name: `модалка#${index}`, color: overlay },
      { name: `s2 в модалке#${index}`, color: over(c.s2, overlay) },
      // Карточка под курсором. На ней мелкий --sub на плашке --s2 — метка
      // задачи на карточке доски. В покое та же пара лежит на --surface, а у
      // тёмного стекла --chBg светлее покоя, и `s2 на surface` её не покрывает.
      { name: `chBg#${index}`, color: hovered },
      { name: `s2 на chBg#${index}`, color: over(c.s2, hovered) },
      // Карточка с помехой (--warnBg, ADR-079): доля --warn в смеси с --surface —
      // то же, что тон этой доли поверх поверхности. На ней — ключ, метка на --s2,
      // значки.
      { name: `warnBg#${index}`, color: over(tint(c.warn, warnBg), surface) },
      { name: `s2 на warnBg#${index}`, color: over(c.s2, over(tint(c.warn, warnBg), surface)) },
    ];
  });

/**
 * Свой пузырь чата (--accSoft, K-58): доля --accent над --surface. У стекла
 * поверхность полупрозрачна, и смесь `color-mix` сводится к тому же: акцент в доле
 * ACC_SOFT_PERCENT плюс «поверхность над страницей» в остальной.
 * На нём — основной текст, время и пометки тоном --sub.
 */
const accSoftOf = (c: AppearanceColors): Plane[] =>
  backdropStops(c.bg).map((page, index) => ({
    name: `accSoft#${index}`,
    color: over(tint(c.accent, ACC_SOFT_PERCENT / 100), over(c.surface, page)),
  }));

/** Тонированная подложка 12% — на странице, на поверхности и в модалке. */
const tintsOf = (c: AppearanceColors, tone: 'accent' | 'warn' | 'err' | 'ok'): Plane[] =>
  backdropStops(c.bg).flatMap((page, index) => [
    { name: `${tone} 12% на bg#${index}`, color: over(tint(c[tone], TINT_ALPHA), page) },
    {
      name: `${tone} 12% на surface#${index}`,
      color: over(tint(c[tone], TINT_ALPHA), over(c.surface, page)),
    },
    {
      name: `${tone} 12% в модалке#${index}`,
      color: over(tint(c[tone], TINT_ALPHA), overlayOf(c, page)),
    },
  ]);

/**
 * Пары «текстовый токен → подложки» из стилей кита:
 * - `ink`/`sub` — везде, в том числе заголовок и описание `Banner` info на
 *   тоне 12% и `Banner` warning / danger на --s2, подпись и подсказка поля;
 * - `accT` — ссылки, ключи, `Badge` brand на тоне акцента;
 * - `ok`/`warn`/`err` — текст статуса, в том числе `Badge` на своём тоне и
 *   ошибка под полем;
 * - `accInk` — подпись на заливке `--accent` (кнопка primary).
 */
const pairsOf = (
  c: AppearanceColors,
  hover: string,
  warnBg: number,
): [keyof AppearanceColors, Plane[]][] => {
  const planes = planesOf(c, hover, warnBg);
  const onBanners = [
    ...planes,
    ...tintsOf(c, 'accent'),
    ...tintsOf(c, 'warn'),
    ...tintsOf(c, 'err'),
    ...accSoftOf(c),
  ];
  return [
    ['ink', onBanners],
    ['sub', onBanners],
    ['accT', [...planes, ...tintsOf(c, 'accent')]],
    ['ok', [...planes, ...tintsOf(c, 'ok')]],
    ['warn', [...planes, ...tintsOf(c, 'warn')]],
    ['err', [...planes, ...tintsOf(c, 'err')]],
    [
      'accInk',
      backdropStops(c.bg).map((page, index) => ({
        name: `accent#${index}`,
        color: over(c.accent, page),
      })),
    ],
    [
      'errInk',
      backdropStops(c.bg).map((page, index) => ({
        name: `err#${index}`,
        color: over(c.err, page),
      })),
    ],
  ];
};

const COMBOS = APPEARANCE_STYLE_ORDER.flatMap((style) =>
  Array.from({ length: APPEARANCE_SCHEME_COUNT }, (_, scheme) =>
    (['light', 'dark'] as AppearanceMode[]).map(
      (mode) => [style, scheme as AppearanceScheme, mode] as const,
    ),
  ).flat(),
);

describe('контраст текстовых токенов', () => {
  it.each(COMBOS)(
    '%s · схема %s · %s — мелкий текст держит порог на всех подложках',
    (style, scheme, mode) => {
      const colors = resolveSchemeColors(style, scheme, mode);
      const failures: string[] = [];

      for (const [token, planes] of pairsOf(
        colors,
        hoverSurfaceOf(style, mode, colors),
        WARN_BG_PERCENT[mode] / 100,
      )) {
        const text = over(colors[token], [0, 0, 0]);
        for (const plane of planes) {
          const ratio = contrastRatio(text, plane.color);
          if (ratio < threshold(style)) {
            failures.push(`${token} ${colors[token]} на ${plane.name}: ${ratio.toFixed(2)}`);
          }
        }
      }

      expect(failures).toStrictEqual([]);
    },
  );
});

/**
 * Рамка поля в фокусе и при ошибке — нетекстовый признак состояния: WCAG 1.4.11
 * требует 3:1 к соседним цветам. Соседи рамки — заливка поля --s2 внутри и
 * подложка снаружи: страница, поверхность карточки, панель модалки. У стекла
 * порог с тем же запасом, что у текста, — 3.1.
 *
 * Токен рамки читается из стилей компонентов, а не выписан здесь: откат рамки
 * фокуса на заливочный --accent (у Бетона 1.2:1 на светлой странице) обязан
 * ронять этот тест, а не проходить мимо него.
 */
const FRAMES: [string, string, string][] = [
  ['src/core/Input/styles.scss', '.ambt-input__field:focus-within', 'border-color'],
  [
    'src/core/Input/styles.scss',
    '.ambt-input--underline .ambt-input__field:focus-within',
    'border-bottom-color',
  ],
  ['src/core/Input/styles.scss', '.ambt-input--error .ambt-input__field', 'border-color'],
  ['src/core/Textarea/styles.scss', '.ambt-textarea__field:focus-within', 'border-color'],
  ['src/core/Textarea/styles.scss', '.ambt-textarea--error .ambt-textarea__field', 'border-color'],
  ['src/core/Select/styles.scss', '.ambt-select__field:focus-within', 'border-color'],
  ['src/core/Select/styles.scss', '.ambt-select--open .ambt-select__field', 'border-color'],
  ['src/core/Select/styles.scss', '.ambt-select--error .ambt-select__field', 'border-color'],
];

const frameToken = ([path, selector, property]: [
  string,
  string,
  string,
]): keyof AppearanceColors => {
  const value = scssDeclarations(readScssRules(path), selector)[property];
  const token = value?.match(/^var\(--([a-zA-Z]+)\)$/)?.[1];
  if (!token) {
    throw new Error(`${selector}: ${property} не токен цвета — ${value}`);
  }
  return token as keyof AppearanceColors;
};

const fieldPlanesOf = (c: AppearanceColors): Plane[] =>
  backdropStops(c.bg).flatMap((page, index) => {
    const surface = over(c.surface, page);
    const overlay = overlayOf(c, page);
    return [
      { name: `bg#${index}`, color: page },
      { name: `surface#${index}`, color: surface },
      { name: `модалка#${index}`, color: overlay },
      { name: `s2#${index}`, color: over(c.s2, page) },
      { name: `s2 на surface#${index}`, color: over(c.s2, surface) },
      { name: `s2 в модалке#${index}`, color: over(c.s2, overlay) },
    ];
  });

describe('контраст рамки поля', () => {
  it.each(COMBOS)(
    '%s · схема %s · %s — рамка фокуса и ошибки держит 3:1 к заливке и подложке',
    (style, scheme, mode) => {
      const colors = resolveSchemeColors(style, scheme, mode);
      const minimum = GLASS_STYLES.has(style) ? 3.1 : 3;
      const failures: string[] = [];

      for (const frame of FRAMES) {
        const token = frameToken(frame);
        const border = over(colors[token], [0, 0, 0]);
        for (const plane of fieldPlanesOf(colors)) {
          const ratio = contrastRatio(border, plane.color);
          if (ratio < minimum) {
            failures.push(`${frame[1]} ${token} на ${plane.name}: ${ratio.toFixed(2)}`);
          }
        }
      }

      expect(failures).toStrictEqual([]);
    },
  );
});
