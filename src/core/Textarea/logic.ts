import { textareaClassNames } from './classNames';
import type { TextareaView, TextareaViewInput } from './model/types';

export const resolveTextareaView = ({
  disabled = false,
  hasError = false,
  hasHint = false,
  autoGrow = false,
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
  controlClassName: autoGrow
    ? `${textareaClassNames.control} ${textareaClassNames.controlAutoGrow}`
    : textareaClassNames.control,
  errorClassName: textareaClassNames.errorMessage,
  hintClassName: textareaClassNames.hint,
  showHint: hasHint,
  isDisabled: disabled,
});

/**
 * Высота растущего поля — по тексту (`autoGrow`). Сначала `auto`: иначе
 * `scrollHeight` не меньше прежней высоты, и стёртый текст поле не сжал бы.
 * Нижний предел даёт `rows`, верхний — `max-height` стилей; выше него поле
 * прокручивается. У поля `box-sizing: border-box` без рамки (рамка — у обёртки),
 * поэтому `scrollHeight` с полями — ровно его высота.
 */
export const fitTextareaHeight = (control: HTMLTextAreaElement | null): void => {
  if (!control) {
    return;
  }
  control.style.height = 'auto';
  if (control.scrollHeight > 0) {
    control.style.height = `${control.scrollHeight}px`;
  } else {
    // Без раскладки (jsdom, скрытое поле) высоту оставляем стилям.
    control.style.height = '';
  }
};
