import type { HTMLAttributes } from 'react';
import type { TaskChipStatusTone, TaskChipType } from '../../../core';

export type { TaskChipStatusTone, TaskChipType };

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
  /** Ключ задачи: «DEV-14». */
  taskKey: string;
  /** Название. Нет доступа к трекеру — не передавать: останется только ключ. */
  title?: string;
  /** Статус словом: «В работе»; в архиве — «в архиве». */
  status?: string;
  /** Категория колонки статуса — цвет точки. По умолчанию `todo`. */
  statusTone?: TaskChipStatusTone;
  /** Тип — иконка 14 его цветом. Без типа иконки нет. */
  type?: TaskChipType;
  /** Задача в архиве: пунктир, --sub, без иконки и точки. */
  archived?: boolean;
}
