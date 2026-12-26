/**
 * `page` — строка под шапкой канала и ЛС (поля 24, поле до 360, справа «Расширенный поиск»).
 * `panel` — строка в панели треда (поля 16, поле на всю ширину).
 */
export type FindBarVariant = 'page' | 'panel';

/** Тон строки состояния: `error` — «Нет совпадений». */
export type FindBarStatusTone = 'default' | 'error';

/** Всё, что нужно ядру для расчёта вида FindBar, без типов конкретного фреймворка. */
export interface FindBarViewInput {
  variant?: FindBarVariant;
  statusTone?: FindBarStatusTone;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface FindBarView {
  rootClassName: string;
  fieldClassName: string;
  statusClassName: string;
  prevClassName: string;
  nextClassName: string;
  advancedClassName: string;
  closeClassName: string;
}

/** Срез события клавиатуры, который нужен ядру: подходит и React, и DOM-событию. */
export interface FindKeyEvent {
  key: string;
  code?: string;
  shiftKey?: boolean;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  /** Идёт набор через IME: Enter подтверждает слово, а не листает совпадения. */
  isComposing?: boolean;
}

/** Что делает клавиша в поле быстрого поиска. */
export type FindKeyAction = 'next' | 'prev' | 'close';
