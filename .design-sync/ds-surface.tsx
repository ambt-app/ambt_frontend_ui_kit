// Обёртка-подложка для превью design-sync (cfg.provider).
//
// Зачем: карточка превью жёстко залита белым (`body{background:#fff}` в
// шаблоне lib/emit.mjs — это контрактная поверхность приложения, её не форкают),
// а @ambt-app/ui-kit — тёмная дизайн-система: `--bg: #0e0e1a`, серая шкала
// инвертирована, светлой темы нет вовсе. На белом ghost-кнопка почти не видна,
// а контраст текста уезжает. Сторибук показывает компоненты на `#0e0e1a`
// (`.storybook/preview.ts` → `initialGlobals.backgrounds.value = 'dark'`),
// поэтому подложка нужна и для совпадения с эталоном, и просто чтобы
// компоненты выглядели так, как их рисовали.
//
// Красим токенами, а не константами: поменяются токены — поменяется и подложка.
//
// ВАЖНО: это строительные леса синка, а не публичный API пакета. В коде
// приложения импортировать `DsSurface` неоткуда — там ту же роль играет
// корневой элемент приложения, которому выставили `--bg`/`--text`
// (см. `.design-sync/conventions.md`).

import { createElement, type ReactNode } from 'react';

export function DsSurface({ children }: { children?: ReactNode }) {
  return createElement(
    'div',
    {
      style: {
        background: 'var(--bg)',
        color: 'var(--text)',
        fontFamily: 'var(--font-sans)',
        padding: '16px',
        borderRadius: '6px',
      },
    },
    children,
  );
}
