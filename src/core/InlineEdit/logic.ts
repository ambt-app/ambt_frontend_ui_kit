import { inlineEditClassNames } from './classNames';
import type {
  InlineEditCommitInput,
  InlineEditKeyAction,
  InlineEditKeyInput,
  InlineEditVariant,
  InlineEditView,
  InlineEditViewInput,
} from './model/types';

const variantClass: Record<InlineEditVariant, string> = {
  title: inlineEditClassNames.title,
  body: inlineEditClassNames.body,
};

/**
 * `keyCode` нажатия, которое принадлежит методу ввода. Safari отдаёт Enter,
 * подтверждающий набор IME, уже после `compositionend` — с `isComposing: false`,
 * но с этим кодом; без проверки выбор иероглифа фиксировал бы всё поле.
 */
const IME_KEY_CODE = 229;

export const resolveInlineEditView = ({
  variant = 'title',
  multiline = false,
  value,
  emptyText,
  placeholder,
  editLabel,
  className,
}: InlineEditViewInput): InlineEditView => {
  // Пустота — после trim: значение из одних пробелов в покое выглядело бы
  // пустой кнопкой без имени. Прототип сравнивает без trim (:2612), но у него
  // такого значения не бывает — заголовок пустым не сохраняется (:2682).
  const isEmpty = value.trim() === '';
  // Без заглушки в покое стоит подсказка поля — как и в самом пустом поле, тем
  // же `--sub`. Кнопка без текста высотой в одни поля и рамку (8px у заголовка)
  // мышью не находится. Прототипу это не нужно: у описания заглушка есть
  // всегда (:2612), а заголовок пустым не бывает (:2682).
  const displayText = isEmpty ? (emptyText ?? placeholder ?? '') : value;

  return {
    rootClassName: [
      inlineEditClassNames.root,
      variantClass[variant],
      multiline ? inlineEditClassNames.multiline : null,
      isEmpty ? inlineEditClassNames.empty : null,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    triggerClassName: inlineEditClassNames.trigger,
    textClassName: inlineEditClassNames.text,
    fieldClassName: inlineEditClassNames.field,
    hintClassName: inlineEditClassNames.hint,
    displayText,
    isEmpty,
    // Имя кнопки — видимый текст: `aria-label` с подписью правки затёр бы его,
    // и скринридер прочёл бы «Нажмите, чтобы изменить название» без самого
    // названия. Поэтому подпись уходит в описание. Кнопке без текста именем
    // служит её `title` — описывать её той же строкой значило бы прочесть её дважды.
    describeTrigger: displayText !== '' && Boolean(editLabel),
  };
};

/**
 * Разбор клавиш поля, общий для адаптеров (прототип :2683–2684).
 *
 * - Однострочное: Enter — фиксация.
 * - Многострочное: Cmd/Ctrl+Enter — фиксация, простой Enter — перенос строки.
 * - Esc — отмена в обоих.
 *
 * Нажатия внутри набора IME не наши: Enter там выбирает вариант, Esc гасит
 * набор, и ни то ни другое не должно закрывать поле.
 */
export const resolveInlineEditKey = ({
  key,
  multiline,
  metaKey,
  ctrlKey,
  isComposing,
  keyCode,
}: InlineEditKeyInput): InlineEditKeyAction => {
  if (isComposing || keyCode === IME_KEY_CODE) {
    return 'none';
  }
  if (key === 'Escape') {
    return 'cancel';
  }
  if (key !== 'Enter') {
    return 'none';
  }
  if (!multiline) {
    return 'commit';
  }
  return metaKey || ctrlKey ? 'commit' : 'none';
};

/**
 * Значение после фиксации (прототип :2682): пустое после trim при `required`
 * откатывается к снимку, непустое остаётся как набрано — без trim.
 */
export const resolveInlineEditCommitValue = ({
  value,
  snapshot,
  required,
}: InlineEditCommitInput): string => (required && value.trim() === '' ? snapshot : value);
