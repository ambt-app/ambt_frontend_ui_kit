import type {
  CalendarMode,
  CalendarRange,
  CalendarRangeEdge,
  CalendarRangeShortcut,
  CalendarShortcut,
  CalendarShortcutTone,
} from '../../../core';

export type {
  CalendarMode,
  CalendarRange,
  CalendarRangeEdge,
  CalendarRangeShortcut,
  CalendarShortcut,
  CalendarShortcutTone,
};

export interface CalendarProps {
  /**
   * Режим: `single` — одна дата, `range` — период «С» — «По» (ADR-076, р. 1;
   * TW-21.47). В периоде над сеткой — кнопки границ (`aria-pressed`): нажатая —
   * граница, которую поставит следующий выбор дня; выбор «С» переводит на «По»,
   * выбор «По» — обратно на «С». Конец раньше начала — границы меняются местами.
   * Границы закрашены как выбранный день, дни между ними — подложкой `--s2`.
   * Имя и значения как в React-адаптере; период — `v-model:range`, а не
   * `v-model`: тип `modelValue` одиночного режима не меняется.
   *
   * По умолчанию: `single`.
   */
  mode?: CalendarMode;
  /**
   * Выбранная дата «YYYY-MM-DD» (`v-model`); `''` — даты нет. Только `single`:
   * тип прежний, чтобы обработчик `(value: string) => …` пережил минорный выпуск.
   *
   * По умолчанию: `''`.
   */
  modelValue?: string;
  /**
   * Период (`v-model:range`) — только `range`: `{ from, to }`, `''` у границы — она
   * открыта. В React-адаптере это `value` у `CalendarRangeProps`.
   *
   * По умолчанию: обе границы открыты.
   */
  range?: CalendarRange;
  /**
   * Сегодняшний день «YYYY-MM-DD». Обязателен: часовой пояс решает потребитель,
   * а кит не читает часы машины.
   */
  today: string;
  /**
   * Показываемый месяц «YYYY-MM» (`v-model:month`) — управляемый режим. Нужен
   * календарю, который живёт постоянно: прототип сбрасывает месяц на месяц
   * срока при каждом открытии (:2632), и такому календарю это делает потребитель.
   */
  month?: string;
  /** Начальный месяц без управления. По умолчанию — месяц значения, иначе `today`. */
  defaultMonth?: string;
  /**
   * Быстрые кнопки над сеткой. Нет кнопок — нет и ряда (в периоде ряд есть
   * всегда: в нём кнопки границ). В `range` — `CalendarRangeShortcut`, период
   * целиком: «Сбросить» — `{ value: { from: '', to: '' }, tone: 'muted' }`.
   */
  shortcuts?: readonly CalendarShortcut[] | readonly CalendarRangeShortcut[];
  /**
   * Подпись кнопки границы периода по её дате: «С 5 окт», «По 11 окт» (TW-21.47);
   * дата `''` — граница открыта. Кит без i18n — передавайте подпись из своего.
   * Умолчание кита английское: «From 2026-10-05», «To …» — у кнопки всегда есть имя.
   */
  rangeEdgeLabel?: (edge: CalendarRangeEdge, date: string) => string;
  /** Двенадцать названий месяцев с января, для подписи «Август 2026». */
  monthNames: readonly string[];
  /** Семь подписей дней недели с понедельника. */
  weekdayNames: readonly string[];
  /** `aria-label` стрелки «‹». Кит без i18n — подписи пропами. */
  prevLabel: string;
  /** `aria-label` стрелки «›». */
  nextLabel: string;
  /**
   * Доступное имя кнопки дня по дате «YYYY-MM-DD» — например, «24 августа 2026».
   * Одна цифра «24» неоднозначна: скринридер не знает, какого она месяца.
   * Обязателен, как подписи стрелок: кит без i18n, а собрать грамматичную дату
   * из `monthNames` он не может — там именительный падеж для подписи месяца, а
   * порядок и падеж в дате у каждого языка свои.
   */
  dayLabel: (date: string) => string;
}
