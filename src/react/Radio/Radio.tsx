import { type FC, useState } from 'react';
// Импорт из ядра компонента напрямую: экспорт в барель ядра подключает координатор.
import { resolveRadioView } from '../../core/Radio';
import type { RadioProps } from './model/types';

export const Radio: FC<RadioProps> = ({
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

  const view = resolveRadioView({ checked, disabled, className });

  return (
    // Нативный input внутри label: имя из чилдренов, стрелочная навигация
    // по группе и семантика radio — бесплатно от браузера; визуал рисуют спаны.
    <label className={view.rootClassName}>
      <input
        {...rest}
        type="radio"
        className={view.inputClassName}
        checked={view.isChecked}
        disabled={view.isDisabled}
        onChange={(event) => {
          // change прилетает только при выборе: уже выбранное радио клик не снимает.
          if (!isControlled) {
            setUncontrolledChecked(event.target.checked);
          }
          onCheckedChange?.(event.target.checked);
        }}
      />
      <span className={view.controlClassName} aria-hidden="true">
        <span className={view.dotClassName} />
      </span>
      {children != null ? <span className={view.labelClassName}>{children}</span> : null}
    </label>
  );
};
