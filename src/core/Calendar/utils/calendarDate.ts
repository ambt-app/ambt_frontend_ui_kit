import type { CalendarDateParts, CalendarMonthParts } from '../model/types';

/**
 * Календарная арифметика на строках «YYYY-MM-DD» — без `Date` и без часового
 * пояса.
 *
 * Срок задачи — календарная дата, а не момент времени (ADR-029). Прототип
 * считает через `new Date(y, m, d)` в местной зоне (:2658, :2663), и в ките
 * это дало бы плавающую ошибку: день, собранный из `Date`, зависит от пояса
 * машины и от перехода на летнее время. Поэтому счёт идёт через номер дня от
 * 1970-01-01 (алгоритм days_from_civil Говарда Хиннанта) — целочисленный и
 * одинаковый в любом поясе и в любом движке. Что считать сегодняшним днём,
 * решает потребитель: кит получает его готовой строкой.
 */

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_PATTERN = /^(\d{4})-(\d{2})$/;
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
const MONTHS_IN_YEAR = 12;
const DAYS_IN_WEEK = 7;

const isLeapYear = (year: number): boolean =>
  year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);

const pad = (value: number, length: number): string => String(value).padStart(length, '0');

/** Сколько дней в месяце; месяц — с единицы. */
export const calendarDaysInMonth = (year: number, month: number): number =>
  month === 2 && isLeapYear(year) ? 29 : (MONTH_LENGTHS[month - 1] ?? 0);

export const formatCalendarMonth = (year: number, month: number): string =>
  `${pad(year, 4)}-${pad(month, 2)}`;

export const formatCalendarDate = (year: number, month: number, day: number): string =>
  `${formatCalendarMonth(year, month)}-${pad(day, 2)}`;

/** Месяц «YYYY-MM» или `null`, если строка им не является. */
export const parseCalendarMonth = (value: string): CalendarMonthParts | null => {
  const match = MONTH_PATTERN.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  return month >= 1 && month <= MONTHS_IN_YEAR ? { year, month } : null;
};

/**
 * Дата «YYYY-MM-DD» или `null`. Несуществующий день (`2026-02-30`) — тоже
 * `null`: иначе арифметика молча перенесла бы его в следующий месяц.
 */
export const parseCalendarDate = (value: string): CalendarDateParts | null => {
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > MONTHS_IN_YEAR || day < 1 || day > calendarDaysInMonth(year, month)) {
    return null;
  }
  return { year, month, day };
};

export const isCalendarDate = (value: string): boolean => parseCalendarDate(value) !== null;

/** Месяц даты: «2026-08-24» → «2026-08». */
export const calendarMonthOf = (date: string): string => date.slice(0, 7);

const requireDate = (date: string): CalendarDateParts => {
  const parts = parseCalendarDate(date);
  if (!parts) {
    throw new RangeError(`Invalid calendar date: "${date}"`);
  }
  return parts;
};

const requireMonth = (month: string): CalendarMonthParts => {
  const parts = parseCalendarMonth(month);
  if (!parts) {
    throw new RangeError(`Invalid calendar month: "${month}"`);
  }
  return parts;
};

/** Номер дня от 1970-01-01 (days_from_civil). Март — первый месяц года эпохи. */
const toDayNumber = ({ year, month, day }: CalendarDateParts): number => {
  const shiftedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(shiftedYear / 400);
  const yearOfEra = shiftedYear - era * 400;
  const monthFromMarch = (month + 9) % MONTHS_IN_YEAR;
  const dayOfYear = Math.floor((153 * monthFromMarch + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146097 + dayOfEra - 719468;
};

/** Обратное к `toDayNumber` (civil_from_days). */
const fromDayNumber = (dayNumber: number): CalendarDateParts => {
  const shifted = dayNumber + 719468;
  const era = Math.floor(shifted / 146097);
  const dayOfEra = shifted - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1460) +
      Math.floor(dayOfEra / 36524) -
      Math.floor(dayOfEra / 146096)) /
      365,
  );
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const monthFromMarch = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * monthFromMarch + 2) / 5) + 1;
  const month = monthFromMarch < 10 ? monthFromMarch + 3 : monthFromMarch - 9;
  return { year: yearOfEra + era * 400 + (month <= 2 ? 1 : 0), month, day };
};

/**
 * Дата, сдвинутая на `days` дней (отрицательные — назад). Через границы месяца
 * и года, с високосным февралём. Невалидная дата — `RangeError`: тихий
 * результат превратился бы в чужой срок.
 */
export const addCalendarDays = (date: string, days: number): string => {
  const next = fromDayNumber(toDayNumber(requireDate(date)) + days);
  return formatCalendarDate(next.year, next.month, next.day);
};

/**
 * День недели с понедельника: 0 — пн, 6 — вс. В прототипе то же самое
 * записано как `(getDay() + 6) % 7` (:2658). 1970-01-01 был четвергом — отсюда
 * сдвиг на три.
 */
export const calendarWeekday = (date: string): number => {
  const dayNumber = toDayNumber(requireDate(date));
  return (((dayNumber + 3) % DAYS_IN_WEEK) + DAYS_IN_WEEK) % DAYS_IN_WEEK;
};

const shiftMonth = ({ year, month }: CalendarMonthParts, delta: number): CalendarMonthParts => {
  const index = year * MONTHS_IN_YEAR + (month - 1) + delta;
  const nextYear = Math.floor(index / MONTHS_IN_YEAR);
  return { year: nextYear, month: index - nextYear * MONTHS_IN_YEAR + 1 };
};

/** Месяц «YYYY-MM», сдвинутый на `delta` месяцев, с переходом года (прототип :2698–2699). */
export const addCalendarMonths = (month: string, delta: number): string => {
  const next = shiftMonth(requireMonth(month), delta);
  return formatCalendarMonth(next.year, next.month);
};

/**
 * Тот же день через `delta` месяцев. Дня нет в целевом месяце (31-е → февраль)
 * — берётся последний: так ведёт PageUp/PageDown сетки дат по APG, и фокус не
 * перепрыгивает через месяц.
 */
export const shiftCalendarDateByMonths = (date: string, delta: number): string => {
  const { year, month, day } = requireDate(date);
  const next = shiftMonth({ year, month }, delta);
  return formatCalendarDate(
    next.year,
    next.month,
    Math.min(day, calendarDaysInMonth(next.year, next.month)),
  );
};
