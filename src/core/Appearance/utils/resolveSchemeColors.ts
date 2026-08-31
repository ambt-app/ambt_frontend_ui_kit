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
 * Собирает полный набор цветовых токенов для сочетания осей.
 *
 * Единственная реализация запекания схем: ею пользуются и генератор токенов, и
 * превью-свотчи экрана оформления — CSS и превью не могут разъехаться
 * (ADR-026, решение 2). Превью каскадом обойтись не может: атрибутные блоки
 * матчат только `:root`, а показывать нужно не текущую комбинацию.
 *
 * Схемы 1–2 накладываются частично, ровно как в прототипе; фолбэки `bgS` и
 * `accT` считаются **после** слияния, иначе акцент схемы потерял бы свой
 * текстовый вариант.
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
    accT: merged.accT ?? merged.accent,
    tex: merged.tex ?? 'none',
  };
};
