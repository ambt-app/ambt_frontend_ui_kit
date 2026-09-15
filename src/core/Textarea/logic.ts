import { textareaClassNames } from './classNames';
import type { TextareaView, TextareaViewInput } from './model/types';

export const resolveTextareaView = ({
  disabled = false,
  hasError = false,
  hasHint = false,
  className,
}: TextareaViewInput): TextareaView => ({
  rootClassName: [
    textareaClassNames.root,
    hasError ? textareaClassNames.error : null,
    disabled ? textareaClassNames.disabled : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  labelClassName: textareaClassNames.label,
  fieldClassName: textareaClassNames.field,
  controlClassName: textareaClassNames.control,
  errorClassName: textareaClassNames.errorMessage,
  hintClassName: textareaClassNames.hint,
  showHint: hasHint,
  isDisabled: disabled,
});
