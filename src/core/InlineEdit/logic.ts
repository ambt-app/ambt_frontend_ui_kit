import { inlineEditClassNames } from './classNames';
import type {
  InlineEditCommitInput,
  InlineEditKeyAction,
  InlineEditKeyInput,
  InlineEditOuterKeyInput,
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
  hasError = false,
  autoGrow = false,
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
      hasError ? inlineEditClassNames.error : null,
      // Растёт только многострочное поле: однострочное и так в одну строку.
      autoGrow && multiline ? inlineEditClassNames.autoGrow : null,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    triggerClassName: inlineEditClassNames.trigger,
    textClassName: inlineEditClassNames.text,
    fieldClassName: inlineEditClassNames.field,
    hintClassName: inlineEditClassNames.hint,
    errorClassName: inlineEditClassNames.errorMessage,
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
 * Слои, которые закрываются своим Esc: список `Select`, меню, поповер, модалка.
 * Кит рисует их только открытыми, поэтому найденный — открыт.
 */
const OVERLAY_SELECTOR =
  '[role="listbox"], [role="menu"], [role="dialog"], [role="alertdialog"], dialog[open]';

/**
 * Поле ввода: его Esc — отмена его собственной правки (`Comment`, второй
 * `InlineEdit`), и отменять заодно эту правку он не должен.
 */
const EDITABLE_SELECTOR =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/**
 * Открыт слой, в котором правки нет. Ищется по документу, а не по цели
 * нажатия: у `Select` фокус остаётся на поле выбора, а список — в портале.
 */
const hasForeignOverlay = (root: Element): boolean =>
  [...document.querySelectorAll(OVERLAY_SELECTOR)].some((overlay) => !overlay.contains(root));

/**
 * Esc вне поля правки с ошибкой — наш (K-33). С ошибкой уход фокуса поле не
 * закрывает, и после щелчка по ошибке или подсказке фокус уже не в поле, а Esc
 * всё равно обещан подсказкой: он откатывает правку, а не закрывает шторку
 * вокруг с черновиком сверх предела.
 *
 * Не наш: нажатие в самом поле (его разбирает поле), нажатие в другом поле
 * ввода (правка комментария, второй `InlineEdit` — Esc отменяет их, а не эту
 * правку), набор IME, уже обработанное нажатие и Esc, пока открыт другой слой — список, меню, поповер
 * или гард несохранённого: его Esc закрывает его, а следующий уже отменит
 * правку. Слушатели слоёв встают позже этого, поэтому уступать надо здесь.
 */
export const isInlineEditOuterEscape = ({
  key,
  defaultPrevented,
  isComposing,
  keyCode,
  target,
  root,
  field,
}: InlineEditOuterKeyInput): boolean => {
  if (key !== 'Escape' || defaultPrevented || isComposing || keyCode === IME_KEY_CODE) {
    return false;
  }
  if (target instanceof Node && field.contains(target)) {
    return false;
  }
  if (target instanceof Element && target.closest(EDITABLE_SELECTOR)) {
    return false;
  }
  return !hasForeignOverlay(root);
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

/**
 * Свойство `overflow-y` прокручивает содержимое: так опознаётся тело шторки —
 * область, до высоты которой растёт поле правки.
 */
const SCROLLING_OVERFLOW = /^(auto|scroll|overlay)$/;

/**
 * Ближайший прокручиваемый по вертикали предок поля: тело шторки, окно,
 * страница. Его размер задаёт предел роста поля (`fitInlineEditField`).
 */
export const inlineEditScrollContainer = (node: HTMLElement): HTMLElement | null => {
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    if (SCROLLING_OVERFLOW.test(getComputedStyle(parent).overflowY)) {
      return parent;
    }
  }
  return null;
};

const px = (value: string): number => Number.parseFloat(value) || 0;

/**
 * Высота растущего поля правки (`autoGrow`, TW-14.40, TW-14.43): по тексту, но
 * не выше видимой области ближайшего прокручиваемого предка — тела шторки — за
 * вычетом его полей и строк под полем (ошибка, подсказка). Выше поле
 * прокручивается само, а подсказка и ошибка остаются на виду. Экранная
 * клавиатура ужимает тело шторки, и предел следует за ним.
 *
 * Сначала `auto`: иначе `scrollHeight` не меньше прежней высоты, и стёртый
 * текст поле не сжал бы. Нижний предел — `rows` поля. Рамка у поля своя, а
 * `scrollHeight` её не включает, поэтому она прибавляется. Без раскладки
 * (jsdom, скрытое поле) высоту и предел оставляем стилям.
 */
export const fitInlineEditField = (field: HTMLTextAreaElement | null): void => {
  if (!field) {
    return;
  }
  field.style.height = 'auto';
  if (field.scrollHeight <= 0) {
    field.style.height = '';
    field.style.maxHeight = '';
    return;
  }
  const style = getComputedStyle(field);
  const borders = px(style.borderTopWidth) + px(style.borderBottomWidth);
  field.style.height = `${field.scrollHeight + borders}px`;

  const container = inlineEditScrollContainer(field);
  const root = field.parentElement;
  if (!container || !root || container.clientHeight <= 0) {
    field.style.maxHeight = '';
    return;
  }
  const containerStyle = getComputedStyle(container);
  const padding = px(containerStyle.paddingTop) + px(containerStyle.paddingBottom);
  // Строки под полем — всё, что в корне правки ниже поля.
  const below = root.getBoundingClientRect().bottom - field.getBoundingClientRect().bottom;
  const limit = container.clientHeight - padding - Math.max(0, below);
  field.style.maxHeight = limit > 0 ? `${Math.floor(limit)}px` : '';
};
