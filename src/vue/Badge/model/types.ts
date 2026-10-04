import type { BadgeStatus } from '../../../core';

export type { BadgeStatus };

export interface BadgeProps {
  /** Статус бейджа (зеркало оси Status макета). По умолчанию `brand`. */
  status?: BadgeStatus;
}
