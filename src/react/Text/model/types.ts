import type { HTMLAttributes } from 'react';
import type { TextTag, TextVariant } from '../../../core';

export type { TextTag, TextVariant };

export interface TextProps extends HTMLAttributes<HTMLElement> {
  /** Вариант типографики (зеркало типографики макета — Inter). По умолчанию `body-regular`. */
  variant?: TextVariant;
  /** HTML-тег корня. По умолчанию `p`. */
  as?: TextTag;
}
