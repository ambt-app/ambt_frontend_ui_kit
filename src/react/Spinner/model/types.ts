import type { HTMLAttributes } from 'react';
import type { SpinnerSize, SpinnerTone } from '../../../core';

export type { SpinnerSize, SpinnerTone };

export interface SpinnerProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Диаметр в px (зеркало Figma Size). По умолчанию `14`. */
  size?: SpinnerSize;
  /** `on-color` — на бренд- и error-подложках. По умолчанию `default`. */
  tone?: SpinnerTone;
  /** Подпись для скринридера. По умолчанию «Загрузка». */
  label?: string;
}
