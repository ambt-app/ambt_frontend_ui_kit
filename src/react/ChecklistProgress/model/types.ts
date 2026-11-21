import type { HTMLAttributes } from 'react';
import type { ChecklistProgressVariant } from '../../../core';

export type { ChecklistProgressVariant };

export interface ChecklistProgressProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'role' | 'children' | 'aria-label'> {
  /** Отмечено пунктов — `checklist_done` (ADR-078, решение 8). */
  done: number;
  /** Всего пунктов — `checklist_total`. Ноль — компонент ничего не рисует. */
  total: number;
  /**
   * `badge` (по умолчанию) — значок «3/5», `role="img"`: карточка доски,
   * «Задачи». `bar` — строка «3 из 5» с полосой 64, `role="progressbar"`: у
   * подписи «Описание» в шторке.
   */
  variant?: ChecklistProgressVariant;
  /**
   * Доступное имя: «Чек-лист: отмечено 3 из 5», «Чек-лист: отмечены все 5».
   * Умолчание кита английское — передавайте своё из i18n.
   */
  label?: string;
  /** Видимый текст строки (`bar`): «3 из 5». У значка текст всегда «3/5». */
  text?: string;
}
