import type { HTMLAttributes } from 'react';
import type { BreadcrumbItem, BreadcrumbsCollapse } from '../../../core';

export type { BreadcrumbItem, BreadcrumbsCollapse };

export interface BreadcrumbsProps extends Omit<HTMLAttributes<HTMLElement>, 'onSelect'> {
  /** Путь от корня пространства; последняя — текущая страница (`aria-current="page"`). */
  items: readonly BreadcrumbItem[];
  /** Доступное имя `nav`: «Путь к странице». */
  label: string;
  /**
   * Переход к предку: обычное нажатие по ссылке и пункт меню «…». Нажатие с
   * модификатором отдаётся браузеру по `href` — новая вкладка.
   */
  onNavigate: (id: string) => void;
  /**
   * Свёртка середины: `auto` — ниже 768 и когда путь не помещается в строку
   * (меряется по ширине `nav`), `always`, `never`. Сворачивается только путь
   * длиннее трёх. По умолчанию `auto`.
   */
  collapse?: BreadcrumbsCollapse;
  /** Подпись «…» для скринридера. По умолчанию: `Show the full path`. */
  moreLabel?: string;
  /** Имя меню скрытых страниц. По умолчанию: `Hidden part of the path`. */
  menuLabel?: string;
}
