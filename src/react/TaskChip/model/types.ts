import type { HTMLAttributes } from 'react';
import type {
  TaskChipSize,
  TaskChipStatusTone,
  TaskChipType,
  TaskChipUnavailable,
} from '../../../core';

export type { TaskChipSize, TaskChipStatusTone, TaskChipType, TaskChipUnavailable };

/**
 * Атрибуты и обработчики (`id`, `data-*`, `onClick`) ложатся на корень в обоих
 * видах — и на ссылку, и на текст без неё; поэтому тип — общий `HTMLElement`,
 * а атрибуты ссылки — только `href`, `target` и `rel`.
 */
export interface TaskChipProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Адрес задачи — чип становится ссылкой. Без него — текст (нет доступа, нет адреса). */
  href?: string;
  /** `_blank` — задача в новой вкладке (WK-09). */
  target?: string;
  rel?: string;
  /**
   * Размер. `compact` — чип в отрывке строки уведомления (K-15): высота 20,
   * текст 12, значок 12, ключ моно 11, название до 132 (на ≤ 767 — до 96).
   * По умолчанию `default`.
   */
  size?: TaskChipSize;
  /** Ключ задачи: «DEV-14». */
  taskKey: string;
  /** Название. Нет доступа — `unavailable="noAccess"`: название не рисуется (K-39). */
  title?: string;
  /** Статус словом: «В работе»; в архиве — «в архиве». */
  status?: string;
  /** Категория колонки статуса — цвет точки. По умолчанию `todo`. */
  statusTone?: TaskChipStatusTone;
  /** Тип — иконка 14 его цветом. Без типа иконки нет. */
  type?: TaskChipType;
  /** Задача в архиве: пунктир, --sub, без иконки и точки. */
  archived?: boolean;
  /**
   * Задача недоступна (ADR-074, решение 5; K-39): `noAccess` — замок и
   * «· нет доступа», `deleted` — «· удалена»; пунктир, --sub и не ссылка,
   * даже если `href` передан. Остаются ключ и подпись; `title`, `status` и
   * `type` не рисуются, даже если переданы.
   */
  unavailable?: TaskChipUnavailable;
  /** Подпись после «·». Кит без словаря — по умолчанию `no access`. */
  noAccessLabel?: string;
  /** Подпись после «·». По умолчанию `deleted`. */
  deletedLabel?: string;
}
