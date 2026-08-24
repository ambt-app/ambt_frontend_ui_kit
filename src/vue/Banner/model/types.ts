import type { BannerTone } from '../../../core';

export type { BannerTone };

export interface BannerProps {
  /** Тон (зеркало Figma Tone). По умолчанию `info`. */
  tone?: BannerTone;
  /** Заголовок в одну строку. */
  title?: string;
  /** Пояснение под заголовком. */
  description?: string;
}
