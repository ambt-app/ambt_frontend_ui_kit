import type { BannerTone } from '../../../core';

export type { BannerTone };

export interface BannerProps {
  /** Тон (зеркало оси Tone макета). По умолчанию `info`. */
  tone?: BannerTone;
  /**
   * Только у `notice` (K-26): рамка --warn — «… не правит с 14:20». По
   * умолчанию `false`.
   */
  attention?: boolean;
  /** Заголовок в одну строку. */
  title?: string;
  /** Пояснение под заголовком. */
  description?: string;
}
