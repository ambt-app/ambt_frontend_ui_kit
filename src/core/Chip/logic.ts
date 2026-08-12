import { chipClassNames } from './classNames';
import type { ChipView, ChipViewInput } from './model/types';

export const resolveChipView = ({
  dismissible = false,
  disabled = false,
  className,
}: ChipViewInput): ChipView => ({
  rootClassName: [chipClassNames.root, disabled ? chipClassNames.disabled : null, className]
    .filter(Boolean)
    .join(' '),
  labelClassName: chipClassNames.label,
  dismissClassName: chipClassNames.dismiss,
  showDismiss: dismissible,
  isDisabled: disabled,
});
