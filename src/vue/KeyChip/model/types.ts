import type { KeyChipSize, KeyChipVariant } from '../../../core';

export type { KeyChipSize, KeyChipVariant };

export interface KeyChipProps {
  /** С рамкой или без (зеркало Figma Style). По умолчанию `bordered`. */
  variant?: KeyChipVariant;
  /** Кегль в px (зеркало Figma Size). По умолчанию `12`. */
  size?: KeyChipSize;
}
