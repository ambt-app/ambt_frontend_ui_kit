import { checkboxClassNames } from './classNames';
import type { CheckboxView, CheckboxViewInput } from './model/types';

export const resolveCheckboxView = ({
  checked = false,
  disabled = false,
  className,
}: CheckboxViewInput): CheckboxView => ({
  rootClassName: [
    checkboxClassNames.root,
    checked ? checkboxClassNames.checked : null,
    disabled ? checkboxClassNames.disabled : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  controlClassName: checkboxClassNames.control,
  iconClassName: checkboxClassNames.icon,
  labelClassName: checkboxClassNames.label,
  isChecked: checked,
  isDisabled: disabled,
});
