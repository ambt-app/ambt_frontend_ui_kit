import type { AvatarInitialsSize, AvatarSize, AvatarTone } from '../../../core';

export type { AvatarInitialsSize, AvatarSize, AvatarTone };

export interface AvatarProps {
  /** Диаметр в px (зеркало Figma Size). По умолчанию `24`. */
  size?: AvatarSize;
  /** Тон инициалов (зеркало Figma Tone). По умолчанию `secondary`. */
  tone?: AvatarTone;
  /**
   * Кегль инициалов. `large` — ступень выше доли стороны, есть только у `20`:
   * 9px вместо 8 (строка списка, карточка канбана). По умолчанию `default`.
   */
  initialsSize?: AvatarInitialsSize;
}
