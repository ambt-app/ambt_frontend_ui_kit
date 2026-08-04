import type { TextTag, TextVariant } from '../../../core';

export type { TextTag, TextVariant };

export interface TextProps {
  /** Вариант типографики (зеркало Figma Typography — Inter). По умолчанию `body-regular`. */
  variant?: TextVariant;
  /** HTML-тег корня. По умолчанию `span`. */
  as?: TextTag;
}
