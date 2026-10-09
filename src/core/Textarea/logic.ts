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

/**
 * Предел растущего поля в строках (`maxRows`): выше него поле прокручивается.
 * Высота строки и поля — из вычисленных стилей, поэтому предел следует за
 * кеглем стилистики. Без числа или без раскладки предел — у стилей (320).
 */
export const limitTextareaRows = (
  control: HTMLTextAreaElement | null,
  maxRows: number | undefined,
): void => {
  if (!control) {
    return;
  }
  if (!maxRows || maxRows <= 0) {
    control.style.maxHeight = '';
    return;
  }
  const style = getComputedStyle(control);
  const line = Number.parseFloat(style.lineHeight);
  if (!Number.isFinite(line)) {
    control.style.maxHeight = '';
    return;
  }
  const padding =
    (Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.paddingBottom) || 0);
  control.style.maxHeight = `${Math.ceil(line * maxRows + padding)}px`;
};
