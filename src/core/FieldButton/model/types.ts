/**
 * Краска значения. Подпись и каретка от тона не зависят — они всегда `--sub`.
 *
 * - `normal` — `--ink`: заданное значение («Разработка», «А. Соколов»).
 * - `muted` — `--sub`: значения нет («Не назначен», «без метки», «не задан»;
 *   прототип :2686–2688).
 * - `danger` — `--err`: срок прошёл (прототип :2687 → dFmt).
 * - `warning` — `--warn`: срок сегодня (там же).
 *
 * Нейтральный тон назван `normal`, а не `default`, — так он зовётся у
 * `PopupItemTone`; `default` в словаре кита нет нигде.
 */
export type FieldButtonTone = 'normal' | 'muted' | 'danger' | 'warning';

/**
 * Что открывает плашка. В прототипе при открытии поповера фокус уходит в поле
 * поиска (прототип :1148), то есть это диалог с комбобоксом внутри, а не голый
 * список, — отсюда умолчание `dialog`. `listbox` — для поповера, который сам
 * является списком.
 */
export type FieldButtonHaspopup = 'listbox' | 'dialog';

/** Всё, что нужно ядру для расчёта вида плашки, без типов конкретного фреймворка. */
export interface FieldButtonViewInput {
  tone?: FieldButtonTone;
  /** Значение моноширинным 12/400 — метка задачи (прототип :1123). */
  mono?: boolean;
  /** Поповер этой плашки открыт: рамка `--accT` (прототип :2671). */
  expanded?: boolean;
  haspopup?: FieldButtonHaspopup;
  /** Только чтение: не кнопка, без каретки и без отклика на наведение. */
  readOnly?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface FieldButtonView {
  className: string;
  labelClassName: string;
  rowClassName: string;
  valueClassName: string;
  caretClassName: string;
  /** Рисовать `<button>`; `false` — статичный `<div>` режима только чтения. */
  isButton: boolean;
  showCaret: boolean;
  /** `undefined` — атрибута нет вовсе: у статичной плашки нечего раскрывать. */
  ariaExpanded: boolean | undefined;
  ariaHaspopup: FieldButtonHaspopup | undefined;
}
