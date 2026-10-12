import type { HTMLAttributes } from 'react';
import type { ProgressBarSize, ProgressBarTone } from '../../../core';

export type { ProgressBarSize, ProgressBarTone };

export interface ProgressBarProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'aria-valuenow' | 'children'> {
  /** Сколько готово, % (0…100); дробное округляется. */
  value: number;
  /** Имя полосы: «Загрузка svc-tracker.pdf», «Место для файлов». */
  'aria-label': string;
  /** `accent`, `warn` (с 90 %), `err` (места нет). По умолчанию `accent`. */
  tone?: ProgressBarTone;
  /** Толщина: 6 — загрузка, 8 — место. По умолчанию 6. */
  size?: ProgressBarSize;
}
