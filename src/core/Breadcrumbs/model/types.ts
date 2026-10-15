/** Страница пути (K-20). Последняя в списке — текущая. */
export interface BreadcrumbItem {
  /** Ключ сегмента и аргумент перехода. */
  id: string;
  /** Название страницы или пространства — полностью: узкий сегмент режется многоточием. */
  label: string;
  /** Адрес предка: открыть в новой вкладке, скопировать ссылку. У текущей не нужен. */
  href?: string;
}

/**
 * Свёртка середины: `auto` — ниже 768 (WK-05.5) и когда путь не помещается в
 * строку (WK-05, AMBT-105), `always`, `never`. Сворачивается только путь
 * длиннее трёх: «первая · … · две последние» (WK-05.2).
 */
export type BreadcrumbsCollapse = 'auto' | 'always' | 'never';

/** Что стоит на месте сегмента: страница пути или «…» скрытой середины. */
export type BreadcrumbSegment =
  | { kind: 'item'; item: BreadcrumbItem; current: boolean }
  | { kind: 'more' };

export interface BreadcrumbsLayout {
  segments: BreadcrumbSegment[];
  /** Страницы под «…» — пункты меню скрытой части пути, сверху вниз. */
  hidden: BreadcrumbItem[];
}

export interface BreadcrumbsViewInput {
  className?: string;
}

export interface BreadcrumbsView {
  rootClassName: string;
  listClassName: string;
  itemClassName: string;
  linkClassName: string;
  currentClassName: string;
  moreClassName: string;
  moreOpenClassName: string;
  separatorClassName: string;
}

/** Замер строки крошек — `resolveBreadcrumbsOverflow`. */
export interface BreadcrumbsOverflowInput {
  /** Сейчас нарисован весь путь, без «…»: только его ширину и можно мерить. */
  showsFullPath: boolean;
  /** Ширина содержимого списка (`scrollWidth`). */
  listWidth: number;
  /** Ширина строки крошек (`clientWidth`). */
  navWidth: number;
  /** Ширина всего пути с прошлого замера; 0 — путь ещё не мерили. */
  fullWidth: number;
}

export interface BreadcrumbsOverflow {
  /** Весь путь в строку не помещается — середину сворачиваем. */
  overflowing: boolean;
  /** Ширина всего пути — для следующего замера, пока середина свёрнута. */
  fullWidth: number;
}
