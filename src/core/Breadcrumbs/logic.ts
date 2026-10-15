import { breadcrumbsClassNames } from './classNames';
import type {
  BreadcrumbItem,
  BreadcrumbsLayout,
  BreadcrumbsOverflow,
  BreadcrumbsOverflowInput,
  BreadcrumbsView,
  BreadcrumbsViewInput,
} from './model/types';

/**
 * Крошки над заголовком страницы вики (K-20; `WikiCrumbs.dc.html`, WK-05,
 * WK-07.1, WK-23.4): предки — ссылки --sub, текущая — последней чернилами,
 * разделитель «›». Длинный путь сворачивает середину в «…» с меню скрытых
 * страниц.
 */

/** Короче — не сворачивается: «…» вместо одной страницы ничего не сберегает. */
export const BREADCRUMBS_COLLAPSE_MIN = 4;

/**
 * Что видно: весь путь или «первая · … · две последние» (`WikiCrumbs` :26,
 * скрыто `slice(1, -2)`). Без страниц — пусто.
 */
export const resolveBreadcrumbs = (
  items: readonly BreadcrumbItem[],
  collapsed: boolean,
): BreadcrumbsLayout => {
  const last = items.length - 1;
  const segment = (item: BreadcrumbItem, index: number) =>
    ({ kind: 'item', item, current: index === last }) as const;
  if (!collapsed || items.length < BREADCRUMBS_COLLAPSE_MIN) {
    return { segments: items.map(segment), hidden: [] };
  }
  const [first] = items;
  const hidden = items.slice(1, -2);
  return {
    segments: [
      ...(first ? [segment(first, 0)] : []),
      { kind: 'more' },
      ...items.slice(-2).map((item, offset) => segment(item, last - 1 + offset)),
    ],
    hidden,
  };
};

/**
 * Не помещается ли путь в строку (WK-05: «Не помещается в строку — середина
 * сворачивается»). Правило про строку, а не про ширину окна: на 1440 глубокий
 * путь вылезал за колонку и давал `main` горизонтальную прокрутку (AMBT-105).
 *
 * Мерить можно только весь путь. Его ширину адаптер запоминает и, пока
 * середина свёрнута, сравнивает уже её со строкой: так путь разворачивается
 * обратно, когда место появилось, и не дёргается туда-сюда на границе. Строка
 * нулевой ширины (крошки скрыты, шторка ещё не раскрылась) — не замер: `null`,
 * ничего не меняем.
 */
export const resolveBreadcrumbsOverflow = ({
  showsFullPath,
  listWidth,
  navWidth,
  fullWidth,
}: BreadcrumbsOverflowInput): BreadcrumbsOverflow | null => {
  if (navWidth <= 0) {
    return null;
  }
  if (showsFullPath) {
    return { overflowing: listWidth > navWidth, fullWidth: listWidth };
  }
  return { overflowing: fullWidth > navWidth, fullWidth };
};

export const resolveBreadcrumbsView = ({ className }: BreadcrumbsViewInput): BreadcrumbsView => ({
  rootClassName: [breadcrumbsClassNames.root, className].filter(Boolean).join(' '),
  listClassName: breadcrumbsClassNames.list,
  itemClassName: breadcrumbsClassNames.item,
  linkClassName: breadcrumbsClassNames.link,
  currentClassName: breadcrumbsClassNames.current,
  moreClassName: breadcrumbsClassNames.more,
  moreOpenClassName: `${breadcrumbsClassNames.more} ${breadcrumbsClassNames.moreOpen}`,
  separatorClassName: breadcrumbsClassNames.separator,
});

/**
 * Обычное нажатие по ссылке-предку переход делает потребитель (роутер); с
 * модификатором или средней кнопкой — браузер по `href`: новая вкладка, окно.
 */
export const isPlainBreadcrumbClick = (event: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): boolean =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
