import { type FC, useState } from 'react';
// Импорт из ядра компонента напрямую: экспорт в барель ядра подключает координатор.
import { resolveSwitchView } from '../../core/Switch';
import type { SwitchProps } from './model/types';

export const Switch: FC<SwitchProps> = ({
  children,
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  className,
  ...rest
}) => {
  const isControlled = checkedProp !== undefined;
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked);
  const checked = isControlled ? Boolean(checkedProp) : uncontrolledChecked;

  const view = resolveSwitchView({ checked, disabled, className });

  return (
    // Нативный checkbox с ролью switch внутри label: семантика тумблера для
    // скринридера, checked/фокус — от браузера; трек и ползунок рисуют спаны.
    <label className={view.rootClassName}>
      <input
        {...rest}
        type="checkbox"
        role="switch"
        className={view.inputClassName}
        checked={view.isChecked}
        aria-checked={view.isChecked}
        disabled={view.isDisabled}
        onChange={(event) => {
          if (!isControlled) {
            setUncontrolledChecked(event.target.checked);
          }
          onCheckedChange?.(event.target.checked);
        }}
      />
      <span className={view.trackClassName} aria-hidden="true">
        <span className={view.thumbClassName} />
      </span>
      {children != null ? <span className={view.labelClassName}>{children}</span> : null}
    </label>
  );
};
