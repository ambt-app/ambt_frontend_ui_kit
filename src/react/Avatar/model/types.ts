import type { HTMLAttributes } from 'react';
import type { AvatarSize, AvatarTone } from '../../../core';

export type { AvatarSize, AvatarTone };

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  /** Диаметр в px (зеркало Figma Size). По умолчанию `24`. */
  size?: AvatarSize;
  /** Тон плашки. По умолчанию `primary` — «человек назначен». */
  tone?: AvatarTone;
}
