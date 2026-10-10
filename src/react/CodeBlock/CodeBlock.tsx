import { CheckIcon, CopyIcon } from '@ambt-app/icons/react';
import { type FC, useRef } from 'react';
import { resolveCodeBlockView, resolveCopyButtonView } from '../../core';
import { Button } from '../Button';
import { useCopyFeedback } from '../shared/useCopyFeedback';
import type { CodeBlockProps } from './model/types';

/**
 * Блок кода с копированием (K-35): шапка с подписью и «Копировать», ниже код
 * без переноса с горизонтальной прокруткой. Логика вида — в ядре
 * (`core/CodeBlock`), копирование — в `useCopyFeedback`.
 *
 * Код — `<pre>` в фокусе с клавиатуры: длинную строку прокручивают стрелками,
 * а при недоступном буфере он получает фокус и выделение.
 */
export const CodeBlock: FC<CodeBlockProps> = ({
  code,
  caption,
  copyLabel,
  copiedLabel,
  copyAriaLabel,
  copiedAriaLabel,
  onCopyResult,
  className,
  ...rest
}) => {
  const { state, copy } = useCopyFeedback(code, onCopyResult);
  const view = resolveCodeBlockView({ state, className });
  const button = resolveCopyButtonView(state, {
    copyLabel,
    copiedLabel,
    copyAriaLabel,
    copiedAriaLabel,
  });
  const codeRef = useRef<HTMLPreElement>(null);

  return (
    <div {...rest} className={view.rootClassName}>
      <div className={view.headerClassName}>
        <span className={view.captionClassName}>{caption}</span>
        <Button
          variant="ghost"
          size="small"
          className={view.buttonClassName}
          icon={button.copied ? <CheckIcon /> : <CopyIcon />}
          aria-label={button.ariaLabel}
          onClick={() => void copy(code, codeRef.current)}
        >
          {button.label}
        </Button>
      </div>
      <pre
        ref={codeRef}
        className={view.codeClassName}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: прокручиваемую вбок область листают стрелками
        tabIndex={0}
      >
        <code>{code}</code>
      </pre>
      <span className={view.statusClassName} role="status">
        {button.status}
      </span>
    </div>
  );
};
