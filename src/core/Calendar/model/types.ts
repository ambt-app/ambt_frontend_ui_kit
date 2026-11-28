/** Части календарной даты «YYYY-MM-DD»: месяц и день считаются с единицы. */
export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

/** Части месяца «YYYY-MM»: месяц считается с единицы. */
export interface CalendarMonthParts {
  year: number;
  month: number;
}

/**
 * Тон быстрой кнопки. `danger` — снятие срока: в прототипе «Убрать срок»
 * набрано `--err` (:2670), остальные — `--ink` (:2668). `muted` — `--sub`:
 * «Сбросить» у периода (TW-21.47, PopoverPanel `st=range`).
 */
export type CalendarShortcutTone = 'default' | 'danger' | 'muted';

/** Режим выбора: одна дата или период из двух (ADR-076, р. 1; TW-21.47). */
export type CalendarMode = 'single' | 'range';

/**
 * Период «С» — «По», обе границы включительно. `''` у границы — она открыта
 * (ADR-076): «с 5 окт» без конца или «по 11 окт» без начала. `from` не позже
 * `to` — это держит ядро (`pickCalendarRange`).
 */
export interface CalendarRange {
  /** Начало «YYYY-MM-DD»; `''` — без начала. */
  from: string;
  /** Конец «YYYY-MM-DD»; `''` — без конца. */
  to: string;
}

/** Граница периода, которую ставит следующий выбор дня: «С» или «По». */
export type CalendarRangeEdge = 'from' | 'to';

/** Быстрая кнопка периода: ставит период целиком. «Сбросить» — `{ from: '', to: '' }`. */
export interface CalendarRangeShortcut {
  label: string;
  value: CalendarRange;
  tone?: CalendarShortcutTone;
}

/** Итог выбора дня в периоде: новый период и граница для следующего выбора. */
export interface CalendarRangePick {
  range: CalendarRange;
  edge: CalendarRangeEdge;
}

/**
 * Быстрая кнопка над сеткой. Набор собирает потребитель — «Сегодня», «Завтра»,
 * «Через неделю», «Убрать срок» (прототип :2668–2670): что считать сегодняшним
 * днём и нужна ли кнопка снятия, решает он, а не кит.
 */
export interface CalendarShortcut {
  label: string;
  /** Дата «YYYY-MM-DD», которую ставит кнопка; `''` — снять значение. */
  value: string;
  tone?: CalendarShortcutTone;
}

/** День месяца в сетке. */
export interface CalendarDayCell {
  /** «YYYY-MM-DD». */
  date: string;
  /** Число месяца — подпись кнопки. */
  day: number;
  /** Выбранный день; в периоде — его граница «С» или «По». */
  selected: boolean;
  /** День строго между границами закрытого периода — подсветка `--s2`. */
  inRange: boolean;
  today: boolean;
  /** Раньше сегодняшнего. Такой день выбирается — он только приглушён. */
  past: boolean;
}

/** Ячейка сетки: день или пустое место до 1-го числа и после последнего. */
export type CalendarGridCell = CalendarDayCell | null;

export interface CalendarGridInput {
  /** Показываемый месяц «YYYY-MM». */
  month: string;
  /** Выбранная дата; `''` — ничего не выбрано. В периоде не читается. */
  value: string;
  /** Период: границы — выбранные дни, дни между ними — `inRange`. */
  range?: CalendarRange;
  today: string;
}

export interface CalendarTabStopInput {
  month: string;
  /** День, на котором фокус стоял последним; `null` — ещё не был в сетке. */
  focusDate: string | null;
  value: string;
  today: string;
}

/**
 * Нажатие клавиши в сетке. Форма совпадает и с DOM `KeyboardEvent`, и с
 * синтетическим событием React, поэтому адаптеры передают событие как есть.
 */
export interface CalendarKeyInput {
  key: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
}

/** Всё, что нужно ядру для расчёта вида календаря, без типов конкретного фреймворка. */
export interface CalendarViewInput {
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface CalendarView {
  className: string;
  shortcutsClassName: string;
  headerClassName: string;
  navClassName: string;
  titleClassName: string;
  gridClassName: string;
  /** Строка `role="row"`: в раскладке её нет (`display: contents`). */
  rowClassName: string;
  weekdayClassName: string;
}

export interface CalendarDayViewInput {
  selected: boolean;
  /** Внутри периода. По умолчанию `false`. */
  inRange?: boolean;
  today: boolean;
  past: boolean;
}

export interface CalendarDayView {
  className: string;
}

export interface CalendarShortcutViewInput {
  tone?: CalendarShortcutTone;
  /**
   * Кнопка границы периода «С …» / «По …», которую поставит следующий выбор дня
   * (`aria-pressed`). Рамка `--accT`. По умолчанию `false`.
   */
  active?: boolean;
}

export interface CalendarShortcutView {
  className: string;
}
