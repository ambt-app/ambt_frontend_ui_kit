import type { AvatarSize, AvatarTone } from '../../../core';

export type { AvatarSize, AvatarTone };

export interface AvatarProps {
  /** Диаметр в px (зеркало Figma Size). По умолчанию `36`. */
  size?: AvatarSize;
  /** Тон инициалов (зеркало Figma Tone). По умолчанию `secondary`. */
  tone?: AvatarTone;
}
