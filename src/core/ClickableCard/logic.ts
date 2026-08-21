import { clickableCardClassNames } from './classNames';
import type { ClickableCardView, ClickableCardViewInput } from './model/types';

export const resolveClickableCardView = ({
  hasIcon = false,
  hasLabel = false,
  className,
}: ClickableCardViewInput): ClickableCardView => ({
  className: [clickableCardClassNames.root, className].filter(Boolean).join(' '),
  showIcon: hasIcon,
  showLabel: hasLabel,
});
