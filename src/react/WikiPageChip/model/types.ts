import type { HTMLAttributes } from 'react';
import type { WikiPageChipUnavailable } from '../../../core';

export type { WikiPageChipUnavailable };

/**
 * Атрибуты и обработчики (`id`, `data-*`, `onClick`) ложатся на корень в обоих
 * видах — и на ссылку, и на текст без неё; поэтому тип — общий `HTMLElement`,
 * а атрибуты ссылки — только `href`, `target` и `rel`.
 */
export interface WikiPageChipProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /**
   * Адрес — чип становится ссылкой: для шторки поверх раздела —
   * `entityDrawerHref({ kind: 'wiki', id })` (ADR-074, решение 2), обычный клик
   * перехватывает потребитель. Без `href` — текст.
   */
  href?: string;
  target?: string;
  rel?: string;
  /** Название страницы. Недоступной странице не рисуется, даже если передано. */
  title?: string;
  /** Пространство: «Разработка». Недоступной странице не рисуется. */
  space?: string;
  /**
   * Страница недоступна (ADR-074, решение 5): `noAccess` — «Нет доступа»,
   * `deleted` — «Удалено». Название и пространство не рисуются.
   */
  unavailable?: WikiPageChipUnavailable;
  /** Страница в корзине: название, пространство, пунктир и `trashedLabel`. */
  trashed?: boolean;
  /** Сводка ещё грузится: иконка и заглушка вместо названия. */
  loading?: boolean;
  /** Подпись «Нет доступа». Кит без словаря — по умолчанию `No access`. */
  noAccessLabel?: string;
  /** Подпись «Удалено». По умолчанию `Deleted`. */
  deletedLabel?: string;
  /** Пометка «в корзине». По умолчанию `In trash`. */
  trashedLabel?: string;
  /** Имя ссылки, пока грузится сводка. По умолчанию `Loading`. */
  loadingLabel?: string;
}
