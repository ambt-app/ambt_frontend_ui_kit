import type { ComponentPropsWithRef } from 'react';
import type { CalendarShortcut, CalendarShortcutTone } from '../../../core';

export type { CalendarShortcut, CalendarShortcutTone };

/**
 * `onChange` у календаря — выбор даты, а не событие DOM, и содержимого снаружи
 * у него нет. Одноимённые атрибуты `div` из типа убраны: иначе потребитель
 * передал бы их и молча потерял.
 */
export interface CalendarProps
  extends Omit<ComponentPropsWithRef<'div'>, 'onChange' | 'defaultValue' | 'children'> {
  /** Выбранная дата «YYYY-MM-DD»; `''` — даты нет. */
  value: string;
  /** Выбор дня или быстрой кнопки. `''` — значение снято («Убрать срок»). */
  onChange: (value: string) => void;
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
  /** Быстрые кнопки над сеткой. Нет кнопок — нет и ряда. */
  shortcuts?: readonly CalendarShortcut[];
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
