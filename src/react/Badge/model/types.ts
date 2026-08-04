import type { HTMLAttributes } from 'react';
import type { BadgeStatus } from '../../../core';

export type { BadgeStatus };

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Статус бейджа (зеркало Figma Status). По умолчанию `brand`. */
  status?: BadgeStatus;
}
