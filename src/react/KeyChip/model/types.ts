import type { HTMLAttributes } from 'react';
import type { KeyChipSize, KeyChipVariant } from '../../../core';

export type { KeyChipSize, KeyChipVariant };

export interface KeyChipProps extends HTMLAttributes<HTMLSpanElement> {
  /** С рамкой или без (зеркало оси Style макета). По умолчанию `bordered`. */
  variant?: KeyChipVariant;
  /** Кегль в px (зеркало оси Size макета). По умолчанию `12`. */
  size?: KeyChipSize;
}
