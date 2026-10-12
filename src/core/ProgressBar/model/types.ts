/**
 * Краска заливки: `accent` — загрузка и место в норме, `warn` — место с 90 %,
 * `err` — места нет (WK-30). Решает потребитель: кит порогов не знает.
 */
export type ProgressBarTone = 'accent' | 'warn' | 'err';

/** Толщина дорожки: 6 — строка загрузки вложения (K-22), 8 — «Место для файлов» (WK-30). */
export type ProgressBarSize = 6 | 8;

export interface ProgressBarViewInput {
  tone?: ProgressBarTone;
  size?: ProgressBarSize;
  className?: string;
}

export interface ProgressBarView {
  className: string;
  fillClassName: string;
}
