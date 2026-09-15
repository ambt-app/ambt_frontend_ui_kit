import { type FC, useId } from 'react';
import { hasContent, resolveTextareaView } from '../../core';
import type { TextareaProps } from './model/types';

export const Textarea: FC<TextareaProps> = ({
  label,
  error,
  hint,
  disabled = false,
  className,
  id: idProp,
  rows = 4,
  'aria-describedby': ariaDescribedBy,
  ...rest
}) => {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  const hasError = Boolean(error);
  // `hasContent`, а не `Boolean`: `hint={cond && '…'}` даёт `false`, и пустая
  // строка под полем не должна его описывать.
  const view = resolveTextareaView({ disabled, hasError, hasHint: hasContent(hint), className });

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
        <textarea
          {...rest}
          id={id}
          rows={rows}
          disabled={view.isDisabled}
          className={view.controlClassName}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
        />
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
