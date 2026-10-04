import type { BannerTone } from '../../../core';

export type { BannerTone };

export interface BannerProps {
  /** Тон (зеркало оси Tone макета). По умолчанию `info`. */
  tone?: BannerTone;
  /** Заголовок в одну строку. */
  title?: string;
  /** Пояснение под заголовком. */
  description?: string;
}
