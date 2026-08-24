import { type FC, useId } from 'react';
import { resolveTextareaView } from '../../core';
import type { TextareaProps } from './model/types';

export const Textarea: FC<TextareaProps> = ({
  label,
  error,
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

  const hasError = Boolean(error);
  const view = resolveTextareaView({ disabled, hasError, className });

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
    </div>
  );
};
