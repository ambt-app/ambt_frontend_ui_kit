import { filterChipClassNames } from './classNames';
import type { FilterChipView, FilterChipViewInput } from './model/types';

export const resolveFilterChipView = ({
  pressed = false,
  popup,
  dismissible = false,
  disabled = false,
  className,
}: FilterChipViewInput): FilterChipView => ({
  rootClassName: [
    filterChipClassNames.root,
    pressed ? filterChipClassNames.on : null,
    dismissible ? filterChipClassNames.dismissible : null,
    disabled ? filterChipClassNames.disabled : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  mainClassName: filterChipClassNames.main,
  labelClassName: filterChipClassNames.label,
  caretClassName: filterChipClassNames.caret,
  dismissClassName: filterChipClassNames.dismiss,
  isPressed: pressed,
  popup,
  showCaret: popup !== undefined,
  showDismiss: dismissible,
  isDisabled: disabled,
});
