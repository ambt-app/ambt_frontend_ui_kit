import type { AvatarSize, AvatarTone } from '../../../core';

export type { AvatarSize, AvatarTone };

export interface AvatarProps {
  /** Диаметр в px (зеркало оси Size макета). По умолчанию `24`. */
  size?: AvatarSize;
  /** Тон плашки. По умолчанию `primary` — «человек назначен». */
  tone?: AvatarTone;
  /** Фотография на всю плашку вместо инициалов (K-46); битая ссылка — откат на инициалы. */
  src?: string;
  /** `alt` фотографии. По умолчанию пустой: имя человека рядом. */
  alt?: string;
}
