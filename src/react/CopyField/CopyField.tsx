import { CheckIcon, CopyIcon } from '@ambt-app/icons/react';
import { type FC, useId, useRef } from 'react';
import { hasContent, resolveCopyButtonView, resolveCopyFieldView } from '../../core';
import { Button } from '../Button';
import { useCopyFeedback } from '../shared/useCopyFeedback';
import type { CopyFieldProps } from './model/types';

/**
 * Поле с копированием (K-34): значение только для чтения моноширинным и
 * «Копировать» рядом. Логика вида — в ядре (`core/CopyField`), копирование — в
 * `useCopyFeedback`.
 *
 * Значение — `role="textbox"` с `aria-readonly` в фокусе с клавиатуры: при
 * недоступном буфере оно получает фокус и выделение, и человек копирует сам.
 */
export const CopyField: FC<CopyFieldProps> = ({
  value,
  label,
  clipboardErrorText,
  copyLabel,
  copiedLabel,
  copyAriaLabel,
  copiedAriaLabel,
  onCopyResult,
  className,
  ...rest
}) => {
  const { state, copy } = useCopyFeedback(value, onCopyResult);
  const view = resolveCopyFieldView({
    state,
    hasClipboardErrorText: hasContent(clipboardErrorText),
    className,
  });
  const button = resolveCopyButtonView(state, {
    copyLabel,
    copiedLabel,
    copyAriaLabel,
    copiedAriaLabel,
  });
  const labelId = useId();
  const valueRef = useRef<HTMLDivElement>(null);

  return (
    <div {...rest} className={view.rootClassName}>
      {label ? (
        <span id={labelId} className={view.labelClassName}>
          {label}
        </span>
      ) : null}
      {view.showNotice ? (
        <p className={view.noticeClassName} role="alert">
          {clipboardErrorText}
        </p>
      ) : null}
      <div className={view.rowClassName}>
        {/* biome-ignore lint/a11y/useSemanticElements: значение переносится по ширине (NF-13.15) — у `input` переноса нет, а `textarea` пришлось бы растить скриптом */}
        <div
          ref={valueRef}
          className={view.valueClassName}
          role="textbox"
          aria-readonly="true"
          aria-labelledby={label ? labelId : undefined}
          tabIndex={0}
        >
          {value}
        </div>
        <Button
          variant="secondary"
          tone="default"
          className={view.buttonClassName}
          icon={button.copied ? <CheckIcon /> : <CopyIcon />}
          aria-label={button.ariaLabel}
          onClick={() => void copy(value, valueRef.current)}
        >
          {button.label}
        </Button>
      </div>
      <span className={view.statusClassName} role="status">
        {button.status}
      </span>
    </div>
  );
};
