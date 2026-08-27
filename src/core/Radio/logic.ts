import { radioClassNames } from './classNames';
import type { RadioView, RadioViewInput } from './model/types';

export const resolveRadioView = ({
  checked = false,
  disabled = false,
  className,
}: RadioViewInput): RadioView => ({
  rootClassName: [
    radioClassNames.root,
    checked ? radioClassNames.checked : null,
    disabled ? radioClassNames.disabled : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  inputClassName: radioClassNames.input,
  controlClassName: radioClassNames.control,
  dotClassName: radioClassNames.dot,
  labelClassName: radioClassNames.label,
  isChecked: checked,
  isDisabled: disabled,
});
