import type { HTMLAttributes } from 'react';
import type { WikiPageChipSize, WikiPageChipUnavailable } from '../../../core';

export type { WikiPageChipSize, WikiPageChipUnavailable };

/**
 * Атрибуты и обработчики (`id`, `data-*`, `onClick`) ложатся на корень в обоих
 * видах — и на ссылку, и на текст без неё; поэтому тип — общий `HTMLElement`,
 * а атрибуты ссылки — только `href`, `target` и `rel`.
 */
export interface WikiPageChipProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /**
   * Адрес — чип становится ссылкой: для шторки поверх раздела —
   * `entityDrawerHref({ kind: 'wiki', ref })` (ADR-074, решение 2), обычный
   * клик перехватывает потребитель. У «нет доступа» и «удалена» ссылки нет
   * (K-38), даже если адрес передан. Без `href` — текст.
   */
  href?: string;
  target?: string;
  rel?: string;
  /**
   * Размер. `compact` — чип в отрывке строки уведомления (K-15): высота 20,
   * текст 12, значок 12, название до 132 (на ≤ 767 — до 96). По умолчанию `default`.
   */
  size?: WikiPageChipSize;
  /** Номер страницы: «Страница 91» у недоступной. */
  number?: string;
  /** Название. У недоступной страницы не рисуется, даже если передано. */
  title?: string;
  /** Пространство: «· Разработка». У недоступной не рисуется. */
  space?: string;
  /** Недоступна: `noAccess` — замок и «нет доступа», `deleted` — «удалена». */
  unavailable?: WikiPageChipUnavailable;
  /** В корзине: «· в корзине» вместо пространства, пунктир; ссылка остаётся. */
  trashed?: boolean;
  /** Пространство в архиве: «· пространство · в архиве», пунктир; ссылка остаётся. */
  archived?: boolean;
  /** Слово перед номером недоступной страницы. Кит без словаря — `Page`. */
  pageLabel?: string;
  /** Подписи после «·». Умолчания английские: `no access`, `deleted`, `in trash`, `archived`. */
  noAccessLabel?: string;
  deletedLabel?: string;
  trashedLabel?: string;
  archivedLabel?: string;
}
