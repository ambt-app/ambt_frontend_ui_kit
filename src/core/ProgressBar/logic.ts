import { progressBarClassNames } from './classNames';
import type { ProgressBarView, ProgressBarViewInput } from './model/types';

/**
 * Полоса одним отрезком: загрузка вложения (K-22, WK-10.3) и место для файлов
 * (WK-30). Не `Progress` (K-12): у того три отрезка счёта задач, `role="img"`, и
 * без задач он не рисуется вовсе, а здесь — одно значение 0…100 и
 * `role="progressbar"`.
 */

/** Значение в целые проценты 0…100: нечисло — 0. */
export const clampProgress = (value: number): number =>
  Number.isFinite(value) ? Math.round(Math.min(Math.max(value, 0), 100)) : 0;

export const resolveProgressBarView = ({
  tone = 'accent',
  size = 6,
  className,
}: ProgressBarViewInput): ProgressBarView => ({
  className: [progressBarClassNames.root, size === 8 && progressBarClassNames.size8, className]
    .filter(Boolean)
    .join(' '),
  fillClassName: [
    progressBarClassNames.fill,
    tone === 'warn' && progressBarClassNames.fillWarn,
    tone === 'err' && progressBarClassNames.fillErr,
  ]
    .filter(Boolean)
    .join(' '),
});
