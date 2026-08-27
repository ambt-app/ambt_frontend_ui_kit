import { switchClassNames } from './classNames';
import type { SwitchView, SwitchViewInput } from './model/types';

export const resolveSwitchView = ({
  checked = false,
  disabled = false,
  className,
}: SwitchViewInput): SwitchView => ({
  rootClassName: [
    switchClassNames.root,
    checked ? switchClassNames.checked : null,
    disabled ? switchClassNames.disabled : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  inputClassName: switchClassNames.input,
  trackClassName: switchClassNames.track,
  thumbClassName: switchClassNames.thumb,
  labelClassName: switchClassNames.label,
  isChecked: checked,
  isDisabled: disabled,
});
