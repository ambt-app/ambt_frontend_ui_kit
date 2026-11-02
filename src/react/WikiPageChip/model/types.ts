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
   * Адрес — чип становится ссылкой: для шторки поверх раздела — `?wiki=<номер>`
   * (AMBT-171), клик перехватывает потребитель. Без `href` — текст.
   */
  href?: string;
  target?: string;
  rel?: string;
  /** Название страницы. Недоступной странице не рисуется, даже если передано. */
  title?: string;
  /** Пространство: «Разработка». Недоступной странице не рисуется. */
  space?: string;
  /** Страница недоступна: `denied` — «Нет доступа», `deleted` — «Удалено». */
  unavailable?: WikiPageChipUnavailable;
  /** Подпись состояния: «Нет доступа», «Удалено». Нужна вместе с `unavailable`. */
  unavailableLabel?: string;
}
