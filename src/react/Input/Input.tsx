import { EyeIcon } from '@ambt-app/icons/react';
import { type FC, useId, useState } from 'react';
import { resolveInputView } from '../../core';
import type { InputProps } from './model/types';

export const Input: FC<InputProps> = ({
  label,
  error,
  type = 'text',
  variant = 'default',
  disabled = false,
  className,
  id: idProp,
  passwordVisible: passwordVisibleProp,
  onPasswordVisibilityChange,
  'aria-describedby': ariaDescribedBy,
  ...rest
}) => {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const errorId = `${id}-error`;

  const [uncontrolledVisible, setUncontrolledVisible] = useState(false);
  const isVisibilityControlled = passwordVisibleProp !== undefined;
  const passwordVisible = isVisibilityControlled ? passwordVisibleProp : uncontrolledVisible;

  const setPasswordVisible = (visible: boolean) => {
    if (!isVisibilityControlled) {
      setUncontrolledVisible(visible);
    }
    onPasswordVisibilityChange?.(visible);
  };

  const hasError = Boolean(error);
  const view = resolveInputView({
    type,
    variant,
    disabled,
    hasError,
    passwordVisible,
    className,
  });

  const describedBy =
    [ariaDescribedBy, hasError ? errorId : undefined].filter(Boolean).join(' ') || undefined;

  return (
    <div className={view.rootClassName}>
      {label ? (
        <label className={view.labelClassName} htmlFor={id}>
          {label}
        </label>
      ) : null}

      <div className={view.fieldClassName}>
        <input
          {...rest}
          id={id}
          type={view.inputType}
          disabled={view.isDisabled}
          className={view.controlClassName}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
        />

        {view.showToggle ? (
          <button
            type="button"
            className={view.toggleClassName}
            disabled={view.isDisabled}
            tabIndex={view.isDisabled ? -1 : undefined}
            aria-label={passwordVisible ? 'Hide password' : 'Show password'}
            aria-pressed={passwordVisible}
            onClick={() => setPasswordVisible(!passwordVisible)}
          >
            <EyeIcon width={20} height={20} />
          </button>
        ) : null}
      </div>

      {hasError ? (
        <p id={errorId} className={view.errorClassName} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};
