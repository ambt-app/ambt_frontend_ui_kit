import { badgeClassNames } from './classNames';
import type { BadgeStatus, BadgeView, BadgeViewInput } from './model/types';

const statusClass: Record<BadgeStatus, string> = {
  brand: badgeClassNames.brand,
  success: badgeClassNames.success,
  error: badgeClassNames.error,
  warning: badgeClassNames.warning,
  info: badgeClassNames.info,
  neutral: badgeClassNames.neutral,
};

export const resolveBadgeView = ({ status = 'brand', className }: BadgeViewInput): BadgeView => ({
  className: [badgeClassNames.root, statusClass[status], className].filter(Boolean).join(' '),
});
