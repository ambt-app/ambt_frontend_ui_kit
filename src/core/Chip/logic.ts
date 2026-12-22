import { chipClassNames } from './classNames';
import type { ChipView, ChipViewInput } from './model/types';

export const resolveChipView = ({
  size = 'sm',
  dismissible = false,
  dot = false,
  disabled = false,
  gone = false,
  dismissDisabled = false,
  className,
}: ChipViewInput): ChipView => ({
  rootClassName: [
    chipClassNames.root,
    size === 'md' ? chipClassNames.md : null,
    size === 'md' && !dismissible ? chipClassNames.fixed : null,
    gone ? chipClassNames.gone : null,
    disabled ? chipClassNames.disabled : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  avatarClassName: chipClassNames.avatar,
  dotClassName: chipClassNames.dot,
  labelClassName: chipClassNames.label,
  dismissClassName: chipClassNames.dismiss,
  showDot: dot,
  showDismiss: dismissible,
  isDisabled: disabled,
  isDismissDisabled: disabled || dismissDisabled,
});
