import type { ComponentPropsWithRef } from 'react';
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

/**
 * `onChange` у календаря — выбор даты, а не событие DOM, и содержимого снаружи
 * у него нет. Одноимённые атрибуты `div` из типа убраны: иначе потребитель
 * передал бы их и молча потерял.
 */
export interface CalendarBaseProps
  extends Omit<ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue' | 'children'> {
  /**
   * Сегодняшний день «YYYY-MM-DD». Обязателен: часовой пояс решает потребитель,
   * а кит не читает часы машины.
   */
  today: string;
  /**
   * Показываемый месяц «YYYY-MM» — управляемый режим. Нужен календарю, который
   * живёт постоянно: прототип сбрасывает месяц на месяц срока при каждом
   * открытии (:2632), и такому календарю это делает потребитель.
   */
  month?: string;
  /** Начальный месяц без управления. По умолчанию — месяц `value`, иначе `today`. */
  defaultMonth?: string;
  /** Смена месяца: стрелки ‹ ›, PageUp/PageDown и стрелки через край месяца. */
  onMonthChange?: (month: string) => void;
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

/**
 * Одна дата — срок задачи (прототип :1160–1179). Прежний контракт `Calendar`:
 * `CalendarProps` остаётся интерфейсом одиночного режима, чтобы `interface …
 * extends CalendarProps` и `Partial<CalendarProps>` у потребителей пережили
 * минорный выпуск; период — отдельный `CalendarRangeProps`.
 */
export interface CalendarProps extends CalendarBaseProps {
  /** Режим. По умолчанию: `single`; период — `CalendarRangeProps`. */
  mode?: 'single';
  /** Выбранная дата «YYYY-MM-DD»; `''` — даты нет. */
  value: string;
  /** Выбор дня или быстрой кнопки. `''` — значение снято («Убрать срок»). */
  onChange: (value: string) => void;
  /** Быстрые кнопки над сеткой. Нет кнопок — нет и ряда. */
  shortcuts?: readonly CalendarShortcut[];
}

/**
 * Период — фильтр «Срок», значение «Период» (ADR-076, р. 1; TW-21.47): две даты
 * включительно, одна — открытый интервал. Над сеткой — кнопки границ «С …» и
 * «По …» (`aria-pressed`): нажатая — граница, которую поставит следующий выбор
 * дня. Выбор «С» переводит на «По», выбор «По» — обратно на «С», так что два
 * щелчка подряд дают период; нажатая «По» без начала — период «по дату». Конец
 * раньше начала — границы меняются местами. Границы закрашены как выбранный
 * день, дни между ними — подложкой `--s2`.
 */
export interface CalendarRangeProps extends CalendarBaseProps {
  mode: 'range';
  /** Период; `''` у границы — она открыта. */
  value: CalendarRange;
  /** Новый период после выбора дня или быстрой кнопки. */
  onChange: (range: CalendarRange) => void;
  /**
   * Быстрые кнопки после кнопок границ: ставят период целиком. «Сбросить» —
   * `{ value: { from: '', to: '' }, tone: 'muted' }` (TW-21.47).
   */
  shortcuts?: readonly CalendarRangeShortcut[];
  /**
   * Подпись кнопки границы по её дате: «С 5 окт», «По 11 окт» (TW-21.47); дата
   * `''` — граница открыта («С …»). Кит без i18n — подпись собирает потребитель.
   */
  rangeEdgeLabel: (edge: CalendarRangeEdge, date: string) => string;
}
