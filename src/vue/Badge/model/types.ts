import type { BadgeStatus } from '../../../core';

export type { BadgeStatus };

export interface BadgeProps {
  /** Статус бейджа (зеркало Figma Status). По умолчанию `brand`. */
  status?: BadgeStatus;
}
