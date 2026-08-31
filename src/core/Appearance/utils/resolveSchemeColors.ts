import { APPEARANCE_STYLES } from '../model/data';
import type {
  AppearanceColors,
  AppearanceMode,
  AppearanceScheme,
  AppearanceStyle,
} from '../model/types';

/**
 * Поверхность всплывающей панели.
 *
 * Плоские стилистики (`bf` пуст или `none`) отдают обычную `surface`. Стеклянные
 * считают её сами: панель порталом висит над страницей, поэтому в светлом режиме
 * это белая вуаль, а в тёмном — сплошной фон схемы с той же прозрачностью.
 * Транскрипция `--sfDD` из прототипа.
 */
const dropdownSurface = (
  style: AppearanceStyle,
  mode: AppearanceMode,
  surface: string,
  bgS: string,
): string => {
  const { bf } = APPEARANCE_STYLES[style].form;
  if (!bf || bf === 'none') {
    return surface;
  }
  const alpha = style === 'frost' ? 0.25 : 0.4;
  if (mode === 'light') {
    return style === 'frost' ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.42)';
  }
  // Схемы задают bgS шестизначным hex — другого формата в данных нет.
  const int = Number.parseInt(bgS.replace('#', ''), 16);
  return `rgba(${(int >> 16) & 255},${(int >> 8) & 255},${int & 255},${alpha})`;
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
