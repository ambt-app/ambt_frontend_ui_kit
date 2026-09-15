import { EyeIcon } from '@ambt-app/icons/react';
import { type FC, useId, useState } from 'react';
import { hasContent, resolveInputView } from '../../core';
import type { InputProps } from './model/types';

/** Код не слово: без подчёркивания орфографии и с заглавными на экранной клавиатуре. */
const CODE_CONTROL_DEFAULTS = { autoCapitalize: 'characters', spellCheck: false } as const;

export const Input: FC<InputProps> = ({
  label,
  error,
  hint,
  type = 'text',
  variant = 'default',
  code = false,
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
  const hintId = `${id}-hint`;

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
    code,
    disabled,
    hasError,
    // `hasContent`, а не `Boolean`: `hint={cond && '…'}` даёт `false`, и пустая
    // строка под полем не должна его описывать.
    hasHint: hasContent(hint),
    passwordVisible,
    className,
  });

  // Порядок id — порядок чтения на экране: описание потребителя, ошибка, подсказка.
  const describedBy =
    [ariaDescribedBy, hasError ? errorId : undefined, view.showHint ? hintId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className={view.rootClassName}>
      {label ? (
        <label className={view.labelClassName} htmlFor={id}>
          {label}
        </label>
      ) : null}

      <div className={view.fieldClassName}>
        <input
          // Умолчания набора кода — до `rest`: атрибут потребителя их перебивает.
          {...(view.isCode ? CODE_CONTROL_DEFAULTS : null)}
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

      {view.showHint ? (
        <p id={hintId} className={view.hintClassName}>
          {hint}
        </p>
      ) : null}
    </div>
  );
};
