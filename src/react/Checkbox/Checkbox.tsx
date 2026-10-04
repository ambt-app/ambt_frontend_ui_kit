import { CheckIcon } from '@ambt-app/icons/react';
import { type FC, useId, useState } from 'react';
import { resolveCheckboxView } from '../../core';
import type { CheckboxProps } from './model/types';

export const Checkbox: FC<CheckboxProps> = ({
  label,
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  presentation = false,
  className,
  id: idProp,
  inputProps,
  ...rest
}) => {
  const generatedId = useId();
  const id = idProp ?? generatedId;

  const isControlled = checkedProp !== undefined;
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked);
  const checked = isControlled ? Boolean(checkedProp) : uncontrolledChecked;

  const setChecked = (next: boolean) => {
    if (!isControlled) {
      setUncontrolledChecked(next);
    }
    onCheckedChange?.(next);
  };

  const view = resolveCheckboxView({ checked, disabled, className });

  const content = (
    <>
      <span className={view.controlClassName} aria-hidden="true">
        <span className={view.iconClassName}>
          <CheckIcon width={12} height={12} />
        </span>
      </span>
      {label ? <span className={view.labelClassName}>{label}</span> : null}
      {inputProps && !presentation ? (
        <input
          {...inputProps}
          type="checkbox"
          checked={view.isChecked}
          disabled={view.isDisabled}
          readOnly
          tabIndex={-1}
          aria-hidden="true"
          style={{
            position: 'absolute',
            opacity: 0,
            pointerEvents: 'none',
            width: 0,
            height: 0,
            ...inputProps.style,
          }}
        />
      ) : null}
    </>
  );

  if (presentation) {
    return <span className={view.rootClassName}>{content}</span>;
  }

  return (
    // Кастомный checkbox: визуал из макета, не native input.
    // biome-ignore lint/a11y/useSemanticElements: button + role=checkbox — контракт компонента
    <button
      {...rest}
      id={id}
      type="button"
      role="checkbox"
      aria-checked={view.isChecked}
      disabled={view.isDisabled}
      className={view.rootClassName}
      onClick={(event) => {
        rest.onClick?.(event);
        if (!event.defaultPrevented && !view.isDisabled) {
          setChecked(!checked);
        }
      }}
    >
      {content}
    </button>
  );
};
