import { APPEARANCE_STYLES } from '../model/data';
import type {
  AppearanceColors,
  AppearanceMode,
  AppearanceScheme,
  AppearanceStyle,
} from '../model/types';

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

  return {
    ...merged,
    bgS: merged.bgS ?? merged.bg,
    accT: merged.accT ?? merged.accent,
    tex: merged.tex ?? 'none',
  };
};
