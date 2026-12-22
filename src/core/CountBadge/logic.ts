import { countBadgeClassNames } from './classNames';
import type { CountBadgeView, CountBadgeViewInput } from './model/types';

/** Наибольшее число, которое значок показывает как есть; дальше — «99+» (ADR-105, решение 2). */
export const COUNT_BADGE_MAX = 99;

/**
 * Подпись счётчика: «1»…«99», дальше «99+». Пустая строка — показывать нечего: ноль, отрицательное
 * и не число (сервер не присылает такого, но значок «0» или «NaN» на рейле — хуже, чем никакого).
 */
export const formatCountBadge = (count: number): string => {
  const whole = Math.floor(count);

  if (!Number.isFinite(whole) || whole <= 0) {
    return '';
  }

  return whole > COUNT_BADGE_MAX ? `${COUNT_BADGE_MAX}+` : String(whole);
};

export const resolveCountBadgeView = ({
  count,
  ringed = false,
  className,
}: CountBadgeViewInput): CountBadgeView => {
  const label = formatCountBadge(count);

  return {
    hidden: label === '',
    label,
    className: [
      countBadgeClassNames.root,
      ringed ? countBadgeClassNames.ringed : undefined,
      className,
    ]
      .filter(Boolean)
      .join(' '),
  };
};
