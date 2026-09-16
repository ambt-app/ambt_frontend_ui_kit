import type { ModalInitialFocus } from './model/types';

/**
 * Поля, которые принимают набор. `combobox` — триггер `Select` кита: он кнопка, а
 * не `select`, но для формы это такое же поле. Погашенные пропускаем — фокус на
 * них не встанет, и форма открылась бы без фокуса вовсе.
 */
const FIELD_SELECTOR = [
  'input:not([type="hidden"]):not(:disabled)',
  'textarea:not(:disabled)',
  'select:not(:disabled)',
  '[contenteditable="true"]',
  '[role="combobox"]:not(:disabled):not([aria-disabled="true"])',
].join(', ');

/** Фокус встал туда, куда просили: `focus()` молча промахивается мимо скрытого и инертного. */
const tryFocus = (element: HTMLElement | null | undefined, preventScroll = false): boolean => {
  if (!element?.isConnected) {
    return false;
  }
  element.focus({ preventScroll });
  return element.ownerDocument.activeElement === element;
};

export interface ModalFocusOnOpenInput {
  /** Панель с `tabindex="-1"` — место фокуса по умолчанию. */
  panel: HTMLElement | null;
  /** Тело: в нём ищется первое поле. */
  body: HTMLElement | null;
  /** Заданный элемент или `first-field`. Ничего — панель. */
  initialFocus?: ModalInitialFocus | HTMLElement | null;
}

/**
 * Поставить фокус после `showModal()`.
 *
 * Платформа отдаёт фокус первому фокусируемому в диалоге, а первым в разметке
 * стоит крестик (на листе — ручка): форма открывалась с фокусом на «Закрыть», и
 * первый же Enter закрывал её. `autoFocus` потребителя в React тут не помогает —
 * окна смонтированы закрытыми, и его `.focus()` уходит в скрытый диалог ещё при
 * загрузке страницы.
 *
 * Порядок:
 * 1. заданный элемент;
 * 2. поле с атрибутом `autofocus` — его платформа уже выбрала сама (во Vue атрибут
 *    доходит до разметки), и перебивать его незачем;
 * 3. `first-field` — первое поле тела;
 * 4. сама панель — как у шторки и поповера: у кнопки при программном фокусе
 *    загоралось бы кольцо, а панель объявляет диалог по заголовку и описанию, и
 *    дальше Tab идёт по порядку.
 */
export const focusModalOnOpen = ({ panel, body, initialFocus }: ModalFocusOnOpenInput): void => {
  if (!panel) {
    return;
  }
  if (initialFocus && initialFocus !== 'first-field' && tryFocus(initialFocus)) {
    return;
  }
  const active = panel.ownerDocument.activeElement;
  if (active instanceof HTMLElement && panel.contains(active) && active.hasAttribute('autofocus')) {
    return;
  }
  if (
    initialFocus === 'first-field' &&
    tryFocus(body?.querySelector<HTMLElement>(FIELD_SELECTOR))
  ) {
    return;
  }
  // Панель не прокручиваем к себе: на листе снизу это сдвинуло бы уже
  // прокрученное содержимое к заголовку.
  tryFocus(panel, true);
};

/**
 * Вернуть фокус после закрытия — туда, куда просит потребитель.
 *
 * Сам по себе возврат делает платформа: `close()` отдаёт фокус тому, кто держал
 * его перед `showModal()`. У вложенных окон это ломается. «Колонки доски» и форма
 * колонки сменяют друг друга в одном обновлении: форма открывается, пока список
 * закрывается, и запоминает фокус уже вне списка, а закрываясь, возвращает его в
 * инертную страницу — фокус падает в `body`.
 *
 * Возврат откладывается на микрозадачу: в том же обновлении может открыться
 * соседнее окно (список, в котором стоит нужная кнопка), и до его `showModal()`
 * кнопка ещё скрыта — фокус на неё не встанет. Микрозадача выполняется после всех
 * эффектов обновления и до отрисовки, поэтому мигания фокуса не видно.
 */
export const returnModalFocus = (target: HTMLElement | null | undefined): void => {
  if (!target) {
    return;
  }
  queueMicrotask(() => {
    tryFocus(target);
  });
};
