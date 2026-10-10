/**
 * Роль правки на месте: заголовок карточки или её описание. Ось отвечает за
 * набор и геометрию, а не за масштаб: `title` — рецепт заголовка шторки
 * (прототип :1096, :1099), `body` — текст описания (прототип :1102, :1106).
 */
export type InlineEditVariant = 'title' | 'body';

/** Всё, что нужно ядру для расчёта вида правки на месте, без типов конкретного фреймворка. */
export interface InlineEditViewInput {
  variant?: InlineEditVariant;
  /** Многострочное поле: переносы в покое сохраняются, у поля ручка по вертикали. */
  multiline?: boolean;
  value: string;
  /** Заглушка в покое, когда значение пусто (прототип :2612). */
  emptyText?: string;
  /** Подсказка пустого поля. В покое она же — заглушка, если `emptyText` не задан. */
  placeholder?: string;
  /** Подсказка кнопки покоя: «Нажмите, чтобы изменить название» (прототип :1099). */
  editLabel?: string;
  /** Есть ошибка правки (K-33): рамка поля --err, фиксация заблокирована. */
  hasError?: boolean;
  /** Многострочное поле растёт по тексту до высоты шторки (TW-14.40). */
  autoGrow?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface InlineEditView {
  rootClassName: string;
  triggerClassName: string;
  textClassName: string;
  fieldClassName: string;
  hintClassName: string;
  errorClassName: string;
  /** Что стоит в покое: значение или заглушка. */
  displayText: string;
  /** Значение пусто — в покое заглушка, и красится она `--sub` (прототип :2677). */
  isEmpty: boolean;
  /**
   * Подпись правки читается описанием кнопки через `aria-describedby`. Только при
   * видимом тексте: у кнопки без текста подпись — уже её имя (через `title`).
   */
  describeTrigger: boolean;
}

/** Что делать с нажатием в поле. */
export type InlineEditKeyAction = 'commit' | 'cancel' | 'none';

export interface InlineEditKeyInput {
  key: string;
  multiline: boolean;
  metaKey: boolean;
  ctrlKey: boolean;
  isComposing: boolean;
  /** Устаревший `keyCode`: нужен только для распознавания набора IME в Safari. */
  keyCode?: number;
}

/** Нажатие на документе, пока поле с ошибкой открыто (`isInlineEditOuterEscape`). */
export interface InlineEditOuterKeyInput {
  key: string;
  defaultPrevented: boolean;
  isComposing: boolean;
  keyCode?: number;
  target: EventTarget | null;
  /** Корень правки: слой вокруг него (модалка с правкой) — не чужой. */
  root: Element;
  field: Element;
}

export interface InlineEditCommitInput {
  /** Значение в поле на момент фиксации. */
  value: string;
  /** Значение на входе в правку. */
  snapshot: string;
  /** Пустое после trim значение не принимается: возвращается снимок. */
  required: boolean;
}
