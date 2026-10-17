import { APPEARANCE_STYLES } from '../model/data';
import type {
  AppearanceColors,
  AppearanceMode,
  AppearanceScheme,
  AppearanceStyle,
} from '../model/types';

/**
 * Вуаль панели списка по стилистикам: `null` — своей поверхности нет.
 *
 * Таблица, а не ветвление по `bf`: у стеклянных стилистик значения разные, и
 * ветка `frost ? … : …` молча отдала бы пятой стилистике числа Линзы. Здесь
 * `satisfies` требует запись для каждой стилистики — забыть её нельзя, а
 * добавить со значением `null` осмысленно: плоская поверхность.
 *
 * Не токены формы, поэтому и не в `AppearanceForm`: наружу уезжает уже
 * посчитанный `--sfDD`, а эта пара — только вход для расчёта.
 */
const DROPDOWN_VEIL = {
  tool: null,
  brut: null,
  frost: { light: 'rgba(255,255,255,0.3)', darkAlpha: 0.25 },
  glass: { light: 'rgba(255,255,255,0.42)', darkAlpha: 0.4 },
} satisfies Record<AppearanceStyle, { light: string; darkAlpha: number } | null>;

/**
 * Поверхность всплывающей панели.
 *
 * Плоские стилистики отдают обычную `surface`. Стеклянные считают её сами:
 * панель порталом висит над страницей, поэтому в светлом режиме это белая
 * вуаль, а в тёмном — сплошной фон схемы с той же прозрачностью.
 * Транскрипция `--sfDD` из прототипа.
 */
const dropdownSurface = (
  style: AppearanceStyle,
  mode: AppearanceMode,
  surface: string,
  bgS: string,
): string => {
  const veil = DROPDOWN_VEIL[style];
  if (!veil) {
    return surface;
  }
  if (mode === 'light') {
    return veil.light;
  }
  // Схемы задают bgS шестизначным hex — другого формата в данных нет.
  const int = Number.parseInt(bgS.replace('#', ''), 16);
  return `rgba(${(int >> 16) & 255},${(int >> 8) & 255},${int & 255},${veil.darkAlpha})`;
};

/**
 * Вуаль панели оверлея — модалки, шторки, нижнего листа — по стилистикам:
 * `null` — своей нет, панель остаётся обычной поверхностью.
 *
 * Панель лежит над скримом `rgb(18 16 13 / 42%)`. В светлом стекле карточная
 * полупрозрачность на уже затемнённой странице выходит серой, и мелкий текст
 * на ней не держит 4.5:1. 0.8 — наименьшая плотность с запасом, при которой
 * держит: нужно 0.78 у Инея и 0.79 у Линзы (ADR-034). В тёмном режиме скрим
 * только углубляет контраст светлого текста, вуаль там не нужна.
 */
const OVERLAY_VEIL = {
  tool: null,
  brut: null,
  frost: 'rgba(255,255,255,0.8)',
  glass: 'rgba(255,255,255,0.8)',
} satisfies Record<AppearanceStyle, string | null>;

/** Поверхность панели над скримом (`--sfM`). */
const overlaySurface = (style: AppearanceStyle, mode: AppearanceMode, surface: string): string =>
  mode === 'light' ? (OVERLAY_VEIL[style] ?? surface) : surface;

/** `#RRGGBB` — без альфы; другого формата сплошных цветов в данных нет. */
const hexToRgb = (hex: string): [number, number, number] => {
  const int = Number.parseInt(hex.replace('#', ''), 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
};

const toHex = (channels: readonly number[]): string =>
  `#${channels
    .map((value) => Math.round(value).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;

/**
 * Подложка листа (`--sheet`, ADR-071): непрозрачная поверхность. Сплошная
 * `surface` (плоские стилистики) — она сама; полупрозрачная `rgba(…)` (стекло)
 * — наложенная по альфе на сплошной фон схемы `bgS`. Так лист выглядит как
 * карточка, а узор `--tex` под ним не просвечивает.
 */
const sheetSurface = (surface: string, bgS: string): string => {
  const match = surface.match(/^rgba?\(([^)]+)\)$/);
  if (!match) {
    return surface;
  }
  const [r = 0, g = 0, b = 0, a = 1] = (match[1] as string).split(',').map(Number.parseFloat);
  const under = hexToRgb(bgS);
  return toHex([r, g, b].map((value, index) => value * a + (under[index] as number) * (1 - a)));
};

/**
 * Собирает полный набор цветовых токенов для сочетания осей.
 *
 * Единственная реализация запекания схем: ею пользуются и генератор токенов, и
 * превью-свотчи экрана оформления — CSS и превью не могут разъехаться
 * (ADR-026, решение 2). Превью каскадом обойтись не может: атрибутные блоки
 * матчат только `:root`, а показывать нужно не текущую комбинацию.
 *
 * Схемы 1–2 накладываются частично, ровно как в прототипе; фолбэки `bgS`,
 * `accT` и `errInk` считаются **после** слияния, иначе акцент схемы потерял бы
 * свой текстовый вариант.
 */
export const resolveSchemeColors = (
  style: AppearanceStyle,
  scheme: AppearanceScheme,
  mode: AppearanceMode,
): AppearanceColors => {
  const definition = APPEARANCE_STYLES[style];
  const base = definition.colors[mode];
  // Индексы литералами, а не `scheme - 1`: кортеж из двух палитр сужается только так.
  const override = scheme === 0 ? {} : definition.palettes[scheme === 1 ? 0 : 1][mode];
  const merged = { ...base, ...override };

  const bgS = merged.bgS ?? merged.bg;

  return {
    ...merged,
    bgS,
    sfDD: dropdownSurface(style, mode, merged.surface, bgS),
    sfM: overlaySurface(style, mode, merged.surface),
    sheet: sheetSurface(merged.surface, bgS),
    accT: merged.accT ?? merged.accent,
    errInk: merged.errInk ?? merged.accInk,
    tex: merged.tex ?? 'none',
  };
};
