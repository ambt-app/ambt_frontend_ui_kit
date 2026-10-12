import type { AnchorHTMLAttributes } from 'react';
import type { TaskChipStatusTone, TaskChipType } from '../../../core';

export type { TaskChipStatusTone, TaskChipType };

export interface TaskChipProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'title'> {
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
