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
 * Свёртка середины: `auto` — ниже 768 (WK-05.5), `always`, `never`. Сворачивается
 * только путь длиннее трёх: «первая · … · две последние» (WK-05.2).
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
