import { type FC, type Ref, useCallback, useId, useLayoutEffect, useRef } from 'react';
import { fitTextareaHeight, hasContent, limitTextareaRows, resolveTextareaView } from '../../core';
import type { TextareaProps } from './model/types';

export const Textarea: FC<TextareaProps> = ({
  label,
  error,
  hint,
  disabled = false,
  className,
  id: idProp,
  rows = 4,
  autoGrow = false,
  maxRows,
  ref,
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
  const view = resolveTextareaView({
    disabled,
    hasError,
    hasHint: hasContent(hint),
    autoGrow,
    className,
  });

  // Своя ссылка на поле — растущему полю, ссылка потребителя — ему же.
  const controlRef = useRef<HTMLTextAreaElement | null>(null);
  const setControl = useCallback(
    (node: HTMLTextAreaElement | null) => {
      controlRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );

  // Высота растущего поля — по тексту: после каждого коммита значения и на
  // смене ширины (перенос строк другой). Неуправляемое поле подстраивается на
  // вводе — значения в пропах у него нет.
  // biome-ignore lint/correctness/useExhaustiveDependencies: значение в теле не читается, но меняет высоту текста
  useLayoutEffect(() => {
    if (autoGrow) {
      limitTextareaRows(controlRef.current, maxRows);
      fitTextareaHeight(controlRef.current);
    }
  }, [autoGrow, rest.value, rows, maxRows]);

  useLayoutEffect(() => {
    const control = controlRef.current;
    if (!autoGrow || !control) {
      return;
    }
    const refit = (): void => fitTextareaHeight(control);
    control.addEventListener('input', refit);
    let width = control.clientWidth;
    const observer =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(() => {
            if (control.clientWidth !== width) {
              width = control.clientWidth;
              refit();
            }
          })
        : null;
    observer?.observe(control);
    return () => {
      control.removeEventListener('input', refit);
      observer?.disconnect();
      control.style.height = '';
      control.style.maxHeight = '';
    };
  }, [autoGrow]);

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
          ref={setControl}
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

/** Ссылка потребителя — функция или объект. */
const assignRef = <T,>(ref: Ref<T> | undefined, value: T | null): void => {
  if (typeof ref === 'function') {
    ref(value);
  } else if (ref) {
    (ref as { current: T | null }).current = value;
  }
};
