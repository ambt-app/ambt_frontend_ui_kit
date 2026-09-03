import { chipClassNames } from './classNames';
import type { ChipView, ChipViewInput } from './model/types';

export const resolveChipView = ({
  dismissible = false,
  dot = false,
  disabled = false,
  className,
}: ChipViewInput): ChipView => ({
  rootClassName: [chipClassNames.root, disabled ? chipClassNames.disabled : null, className]
    .filter(Boolean)
    .join(' '),
  dotClassName: chipClassNames.dot,
  labelClassName: chipClassNames.label,
  dismissClassName: chipClassNames.dismiss,
  showDot: dot,
  showDismiss: dismissible,
  isDisabled: disabled,
});
