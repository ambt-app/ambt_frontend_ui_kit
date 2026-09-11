import { describe, expect, it } from 'vitest';
import {
  addCalendarDays,
  addCalendarMonths,
  calendarDaysInMonth,
  calendarMonthOf,
  calendarWeekday,
  isCalendarDate,
  parseCalendarDate,
  parseCalendarMonth,
  shiftCalendarDateByMonths,
} from '../utils/calendarDate';

/** Эталон через UTC: у него нет ни пояса, ни перехода на летнее время. */
const utcKey = (time: number): string => new Date(time).toISOString().slice(0, 10);
const DAY_MS = 86_400_000;

describe('parseCalendarDate', () => {
  it('reads a real date', () => {
    expect(parseCalendarDate('2026-08-24')).toEqual({ year: 2026, month: 8, day: 24 });
  });

  it('accepts February 29 only in leap years', () => {
    expect(isCalendarDate('2024-02-29')).toBe(true);
    expect(isCalendarDate('2000-02-29')).toBe(true);
    expect(isCalendarDate('2026-02-29')).toBe(false);
    expect(isCalendarDate('1900-02-29')).toBe(false);
  });

  it('rejects days and months that do not exist', () => {
    expect(isCalendarDate('2026-04-31')).toBe(false);
    expect(isCalendarDate('2026-13-01')).toBe(false);
    expect(isCalendarDate('2026-00-10')).toBe(false);
    expect(isCalendarDate('2026-08-00')).toBe(false);
  });

  it('rejects anything but YYYY-MM-DD', () => {
    expect(isCalendarDate('')).toBe(false);
    expect(isCalendarDate('2026-8-24')).toBe(false);
    expect(isCalendarDate('24.08.2026')).toBe(false);
    expect(isCalendarDate('2026-08-24T00:00')).toBe(false);
  });
});

describe('parseCalendarMonth', () => {
  it('reads YYYY-MM and rejects the rest', () => {
    expect(parseCalendarMonth('2026-08')).toEqual({ year: 2026, month: 8 });
    expect(parseCalendarMonth('2026-13')).toBeNull();
    expect(parseCalendarMonth('2026-08-01')).toBeNull();
  });
});

describe('calendarDaysInMonth', () => {
  it('knows month lengths and leap Februaries', () => {
    expect(calendarDaysInMonth(2026, 8)).toBe(31);
    expect(calendarDaysInMonth(2026, 9)).toBe(30);
    expect(calendarDaysInMonth(2026, 2)).toBe(28);
    expect(calendarDaysInMonth(2028, 2)).toBe(29);
  });
});

describe('addCalendarDays', () => {
  it('crosses month and year boundaries both ways', () => {
    expect(addCalendarDays('2026-08-31', 1)).toBe('2026-09-01');
    expect(addCalendarDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addCalendarDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addCalendarDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addCalendarDays('2026-08-24', 7)).toBe('2026-08-31');
  });

  // Прямой прогон по 60 годам против UTC: алгоритм целочисленный, и одна
  // ошибка в границе эпохи или века видна только на конкретном дне.
  it('agrees with UTC on every day from 1970 to 2030', () => {
    const start = Date.UTC(1970, 0, 1);
    let key = '1970-01-01';
    for (let offset = 1; offset <= 22_000; offset += 1) {
      key = addCalendarDays(key, 1);
      expect(key).toBe(utcKey(start + offset * DAY_MS));
    }
  });

  it('refuses an invalid date instead of guessing', () => {
    expect(() => addCalendarDays('2026-02-30', 1)).toThrow(RangeError);
  });
});

describe('calendarWeekday', () => {
  it('counts from Monday', () => {
    // Август 2026 начинается в субботу (прототип :2658 — lead 5).
    expect(calendarWeekday('2026-08-01')).toBe(5);
    expect(calendarWeekday('2026-08-24')).toBe(0);
    expect(calendarWeekday('2026-08-30')).toBe(6);
    // До эпохи номер дня отрицательный — остаток обязан остаться в 0…6:
    // у 28.12.1969 (вс) номер −4, и голый `% 7` дал бы −1.
    expect(calendarWeekday('1969-12-28')).toBe(6);
  });

  it('agrees with UTC across leap years and centuries', () => {
    for (let offset = -40_000; offset <= 40_000; offset += 97) {
      const time = Date.UTC(1970, 0, 1) + offset * DAY_MS;
      expect(calendarWeekday(utcKey(time))).toBe((new Date(time).getUTCDay() + 6) % 7);
    }
  });
});

describe('addCalendarMonths', () => {
  it('pages across the year both ways (прототип :2698–2699)', () => {
    expect(addCalendarMonths('2026-12', 1)).toBe('2027-01');
    expect(addCalendarMonths('2026-01', -1)).toBe('2025-12');
    expect(addCalendarMonths('2026-08', 25)).toBe('2028-09');
  });

  it('refuses an invalid month', () => {
    expect(() => addCalendarMonths('2026-13', 1)).toThrow(RangeError);
  });
});

describe('shiftCalendarDateByMonths', () => {
  it('keeps the day of month', () => {
    expect(shiftCalendarDateByMonths('2026-08-24', 1)).toBe('2026-09-24');
    expect(shiftCalendarDateByMonths('2026-12-15', 1)).toBe('2027-01-15');
  });

  it('clamps to the last day of a shorter month', () => {
    expect(shiftCalendarDateByMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(shiftCalendarDateByMonths('2024-03-31', -1)).toBe('2024-02-29');
    expect(shiftCalendarDateByMonths('2026-08-31', 1)).toBe('2026-09-30');
  });
});

describe('calendarMonthOf', () => {
  it('cuts the month off a date', () => {
    expect(calendarMonthOf('2026-08-24')).toBe('2026-08');
  });
});
