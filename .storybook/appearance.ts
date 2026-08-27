import { APPEARANCE_SCHEME_COUNT, APPEARANCE_STYLE_ORDER, APPEARANCE_STYLES } from '../src/core';

/**
 * Три оси оформления в тулбаре — общий модуль обоих Storybook (React и Vue):
 * CSS у них один, оси обязаны переключаться одинаково.
 *
 * Свой декоратор вместо addon-themes: тот рассчитан на одну ось, а 24 плоских
 * «темы» в тулбаре повторяли бы отклонённое решением 1 ADR-026 «одно имя темы».
 */
export const appearanceGlobalTypes = {
  style: {
    name: 'Стилистика',
    description: 'Ось data-style',
    toolbar: {
      icon: 'paintbrush' as const,
      items: APPEARANCE_STYLE_ORDER.map((value) => ({
        value,
        title: APPEARANCE_STYLES[value].label,
      })),
      dynamicTitle: true,
    },
  },
  scheme: {
    name: 'Схема',
    description: 'Ось data-scheme; имена зависят от стилистики, поэтому в тулбаре индексы',
    toolbar: {
      icon: 'contrast' as const,
      items: Array.from({ length: APPEARANCE_SCHEME_COUNT }, (_, index) => ({
        value: String(index),
        title: `Схема ${index}`,
      })),
      dynamicTitle: true,
    },
  },
  mode: {
    name: 'Режим',
    description: 'Ось data-mode',
    toolbar: {
      icon: 'sun' as const,
      items: [
        { value: 'light', title: 'Светлый' },
        { value: 'dark', title: 'Тёмный' },
      ],
      dynamicTitle: true,
    },
  },
};

/** Дефолтная комбинация продукта: Верстак · схема 0 · светлый. */
export const appearanceInitialGlobals = {
  style: 'tool',
  scheme: '0',
  mode: 'light',
};

/**
 * Ставит оси на корень документа превью. Именно documentElement iframe'а:
 * токены таргетят `:root[data-…]`, обёртка-div вокруг стори не матчится.
 */
export const applyAppearanceGlobals = (globals: Record<string, unknown>): void => {
  const root = document.documentElement;

  root.setAttribute('data-style', String(globals.style ?? appearanceInitialGlobals.style));
  root.setAttribute('data-scheme', String(globals.scheme ?? appearanceInitialGlobals.scheme));
  root.setAttribute('data-mode', String(globals.mode ?? appearanceInitialGlobals.mode));
};
