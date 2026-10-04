import type { AvatarSize, AvatarTone } from '../../../core';

export type { AvatarSize, AvatarTone };

export interface AvatarProps {
  /** Диаметр в px (зеркало оси Size макета). По умолчанию `24`. */
  size?: AvatarSize;
  /** Тон инициалов (зеркало оси Tone макета). По умолчанию `secondary`. */
  tone?: AvatarTone;
}
