import { afterEach, describe, expect, it } from 'vitest';
import { calendarClassNames } from '../classNames';
import {
  buildCalendarMonthGrid,
  focusCalendarDay,
  formatCalendarTitle,
  normalizeCalendarRange,
  pickCalendarRange,
  readCalendarEventDate,
  resolveCalendarDayView,
  resolveCalendarKeyTarget,
  resolveCalendarMonth,
  resolveCalendarNavMonth,
  resolveCalendarRangeAnchor,
  resolveCalendarRangeEdge,
  resolveCalendarShortcutView,
  resolveCalendarTabStop,
  resolveCalendarView,
} from '../logic';

const MONTH_NAMES = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

describe('resolveCalendarView', () => {
  it('puts the consumer className after the root', () => {
    expect(resolveCalendarView({ className: 'due-picker' }).className).toBe(
      `${calendarClassNames.root} due-picker`,
    );
    expect(resolveCalendarView({}).gridClassName).toBe(calendarClassNames.grid);
  });
});

describe('resolveCalendarShortcutView', () => {
  it('paints the danger tone (прототип :2670)', () => {
    expect(resolveCalendarShortcutView({ tone: 'danger' }).className).toBe(
      `${calendarClassNames.shortcut} ${calendarClassNames.shortcutDanger}`,
    );
    expect(resolveCalendarShortcutView({}).className).toBe(calendarClassNames.shortcut);
  });
});

describe('resolveCalendarDayView', () => {
  it('marks today, past and selected days', () => {
    expect(resolveCalendarDayView({ selected: false, today: true, past: false }).className).toBe(
      `${calendarClassNames.day} ${calendarClassNames.dayToday}`,
    );
    expect(resolveCalendarDayView({ selected: false, today: false, past: true }).className).toBe(
      `${calendarClassNames.day} ${calendarClassNames.dayPast}`,
    );
    expect(resolveCalendarDayView({ selected: true, today: false, past: false }).className).toBe(
      `${calendarClassNames.day} ${calendarClassNames.daySelected}`,
    );
  });

  // Прототип :2664: рамка «сегодня» только при `isTod && !isSel`, цвет
  // выбранного — `--accInk` раньше приглушённого прошедшего.
  it('lets the selection win over today and past', () => {
    expect(resolveCalendarDayView({ selected: true, today: true, past: false }).className).toBe(
      `${calendarClassNames.day} ${calendarClassNames.daySelected}`,
    );
    expect(resolveCalendarDayView({ selected: true, today: false, past: true }).className).toBe(
      `${calendarClassNames.day} ${calendarClassNames.daySelected}`,
    );
  });
});

describe('resolveCalendarMonth', () => {
  it('opens on the month of the value, else of today (прототип :2631–2632)', () => {
    expect(resolveCalendarMonth('2026-10-05', '2026-08-24')).toBe('2026-10');
    expect(resolveCalendarMonth('', '2026-08-24')).toBe('2026-08');
    expect(resolveCalendarMonth('garbage', '2026-08-24')).toBe('2026-08');
  });
});

describe('resolveCalendarNavMonth', () => {
  it('pages a month with the arrows across the year (прототип :2698–2699)', () => {
    expect(resolveCalendarNavMonth('2026-01', -1)).toBe('2025-12');
    expect(resolveCalendarNavMonth('2026-12', 1)).toBe('2027-01');
  });

  // Кривой месяц даёт пустую сетку — и стрелка не должна ронять обработчик.
  it('does not page from an invalid month', () => {
    expect(resolveCalendarNavMonth('2026-13', -1)).toBeNull();
    expect(resolveCalendarNavMonth('garbage', 1)).toBeNull();
  });
});

describe('buildCalendarMonthGrid', () => {
  const august = buildCalendarMonthGrid({
    month: '2026-08',
    value: '2026-08-28',
    today: '2026-08-24',
  });

  it('starts weeks on Monday with leading blanks (прототип :2658)', () => {
    // 1 августа 2026 — суббота: пять пустых ячеек до него.
    expect(august[0]?.slice(0, 5)).toEqual([null, null, null, null, null]);
    expect(august[0]?.[5]?.date).toBe('2026-08-01');
  });

  it('pads the tail to a whole week (прототип :2666)', () => {
    // 5 + 31 = 36 ячеек, добито до 42 — шесть недель.
    expect(august).toHaveLength(6);
    expect(august.every((row) => row.length === 7)).toBe(true);
    expect(august[5]?.filter((cell) => cell === null)).toHaveLength(6);
  });

  it('fits a month that starts on Monday into four rows', () => {
    // Февраль 2027: 1-е — понедельник, 28 дней, ни одной пустой ячейки.
    const february = buildCalendarMonthGrid({ month: '2027-02', value: '', today: '2026-08-24' });

    expect(february).toHaveLength(4);
    expect(february.flat().every((cell) => cell !== null)).toBe(true);
  });

  it('flags selected, today and past days (прототип :2663)', () => {
    const days = august.flat().filter((cell) => cell !== null);
    const byDate = (date: string) => days.find((cell) => cell.date === date);

    expect(byDate('2026-08-28')).toMatchObject({ day: 28, selected: true, past: false });
    expect(byDate('2026-08-24')).toMatchObject({ today: true, past: false });
    expect(byDate('2026-08-23')).toMatchObject({ past: true, today: false });
    expect(days.filter((cell) => cell.selected)).toHaveLength(1);
  });

  it('renders nothing for an invalid month', () => {
    expect(buildCalendarMonthGrid({ month: '2026-13', value: '', today: '2026-08-24' })).toEqual(
      [],
    );
  });
});

describe('resolveCalendarTabStop', () => {
  const base = { month: '2026-08', focusDate: null, value: '', today: '2026-08-24' };

  it('prefers the last focused day, then the value, then today', () => {
    expect(resolveCalendarTabStop({ ...base, focusDate: '2026-08-03', value: '2026-08-12' })).toBe(
      '2026-08-03',
    );
    expect(resolveCalendarTabStop({ ...base, value: '2026-08-12' })).toBe('2026-08-12');
    expect(resolveCalendarTabStop(base)).toBe('2026-08-24');
  });

  // После листания стрелкой ‹ › прежние кандидаты остались в другом месяце —
  // точка табуляции не должна пропасть из сетки вместе с ними.
  it('falls back to the 1st when no candidate is in the shown month', () => {
    expect(
      resolveCalendarTabStop({
        month: '2026-10',
        focusDate: '2026-08-03',
        value: '2026-09-12',
        today: '2026-08-24',
      }),
    ).toBe('2026-10-01');
  });
});

describe('resolveCalendarKeyTarget', () => {
  // 12 августа 2026 — среда.
  const from = '2026-08-12';

  it('moves by a day with left and right arrows', () => {
    expect(resolveCalendarKeyTarget(from, { key: 'ArrowLeft' })).toBe('2026-08-11');
    expect(resolveCalendarKeyTarget(from, { key: 'ArrowRight' })).toBe('2026-08-13');
  });

  it('moves by a week with up and down arrows', () => {
    expect(resolveCalendarKeyTarget(from, { key: 'ArrowUp' })).toBe('2026-08-05');
    expect(resolveCalendarKeyTarget(from, { key: 'ArrowDown' })).toBe('2026-08-19');
  });

  it('jumps to Monday and Sunday with Home and End', () => {
    expect(resolveCalendarKeyTarget(from, { key: 'Home' })).toBe('2026-08-10');
    expect(resolveCalendarKeyTarget(from, { key: 'End' })).toBe('2026-08-16');
  });

  it('pages a month with PageUp and PageDown, clamping the day', () => {
    expect(resolveCalendarKeyTarget(from, { key: 'PageUp' })).toBe('2026-07-12');
    expect(resolveCalendarKeyTarget('2026-08-31', { key: 'PageDown' })).toBe('2026-09-30');
  });

  it('crosses the month edge with arrows', () => {
    expect(resolveCalendarKeyTarget('2026-08-31', { key: 'ArrowRight' })).toBe('2026-09-01');
    expect(resolveCalendarKeyTarget('2026-08-03', { key: 'ArrowUp' })).toBe('2026-07-27');
  });

  // Esc и Tab — не наши: Esc закрывает поповер уровнем выше, а обработанный
  // (defaultPrevented) Esc шторка пропустила бы, и поповер остался бы открытым.
  it('leaves other keys and browser shortcuts alone', () => {
    expect(resolveCalendarKeyTarget(from, { key: 'Escape' })).toBeNull();
    expect(resolveCalendarKeyTarget(from, { key: 'Tab' })).toBeNull();
    expect(resolveCalendarKeyTarget(from, { key: 'Enter' })).toBeNull();
    expect(resolveCalendarKeyTarget(from, { key: 'ArrowLeft', altKey: true })).toBeNull();
    expect(resolveCalendarKeyTarget(from, { key: 'Home', ctrlKey: true })).toBeNull();
    expect(resolveCalendarKeyTarget(from, { key: 'ArrowRight', metaKey: true })).toBeNull();
  });

  // По APG Shift+PageUp/PageDown листает год, а решение владельца — только
  // месяц: выдавать месяц за год сетка не должна, и сочетание не её.
  it('leaves Shift combinations alone', () => {
    expect(resolveCalendarKeyTarget(from, { key: 'PageDown', shiftKey: true })).toBeNull();
    expect(resolveCalendarKeyTarget(from, { key: 'PageUp', shiftKey: true })).toBeNull();
    expect(resolveCalendarKeyTarget(from, { key: 'ArrowRight', shiftKey: true })).toBeNull();
  });

  it('ignores a date that is not a date', () => {
    expect(resolveCalendarKeyTarget('', { key: 'ArrowRight' })).toBeNull();
  });
});

describe('formatCalendarTitle', () => {
  it('names the month and year (прототип :2697)', () => {
    expect(formatCalendarTitle('2026-08', MONTH_NAMES)).toBe('Август 2026');
    expect(formatCalendarTitle('bad', MONTH_NAMES)).toBe('');
  });
});

describe('day lookup in the DOM', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('reads the date of the day under an event target', () => {
    document.body.innerHTML = '<button data-date="2026-08-12"><span>12</span></button><p></p>';

    expect(readCalendarEventDate(document.querySelector('span'))).toBe('2026-08-12');
    expect(readCalendarEventDate(document.querySelector('p'))).toBeNull();
    expect(readCalendarEventDate(null)).toBeNull();
  });

  it('focuses a day by its date', () => {
    document.body.innerHTML = '<div><button data-date="2026-08-12">12</button></div>';
    const grid = document.querySelector('div');

    expect(focusCalendarDay(grid, '2026-08-12')).toBe(true);
    expect(document.activeElement?.getAttribute('data-date')).toBe('2026-08-12');
    expect(focusCalendarDay(grid, '2026-09-01')).toBe(false);
  });
});

describe('период (ADR-076, р. 1; TW-21.47)', () => {
  const range = (from: string, to: string) => ({ from, to });

  it('нормализует границы: кривая — открытая, перепутанные — переставлены', () => {
    expect(normalizeCalendarRange(range('2026-10-11', '2026-10-05'))).toEqual(
      range('2026-10-05', '2026-10-11'),
    );
    expect(normalizeCalendarRange(range('завтра', '2026-10-11'))).toEqual(range('', '2026-10-11'));
    expect(normalizeCalendarRange(range('', ''))).toEqual(range('', ''));
  });

  it('берёт якорем начало, без него — конец', () => {
    expect(resolveCalendarRangeAnchor(range('2026-10-05', '2026-10-11'))).toBe('2026-10-05');
    expect(resolveCalendarRangeAnchor(range('', '2026-10-11'))).toBe('2026-10-11');
    expect(resolveCalendarRangeAnchor(range('', ''))).toBe('');
  });

  it('нажимает «По» у открытого «с …», остальным — «С»', () => {
    expect(resolveCalendarRangeEdge(range('', ''))).toBe('from');
    expect(resolveCalendarRangeEdge(range('2026-10-05', ''))).toBe('to');
    expect(resolveCalendarRangeEdge(range('2026-10-05', '2026-10-11'))).toBe('from');
    expect(resolveCalendarRangeEdge(range('', '2026-10-11'))).toBe('from');
  });

  it('двумя выборами подряд даёт закрытый период', () => {
    const first = pickCalendarRange(range('', ''), '2026-10-05', 'from');
    expect(first).toEqual({ range: range('2026-10-05', ''), edge: 'to' });
    const second = pickCalendarRange(first.range, '2026-10-11', first.edge);
    expect(second).toEqual({ range: range('2026-10-05', '2026-10-11'), edge: 'from' });
  });

  it('конец раньше начала меняет границы местами', () => {
    expect(pickCalendarRange(range('2026-10-11', ''), '2026-10-05', 'to')).toEqual({
      range: range('2026-10-05', '2026-10-11'),
      edge: 'from',
    });
  });

  it('новое начало позже конца снимает конец', () => {
    expect(pickCalendarRange(range('2026-10-05', '2026-10-11'), '2026-10-20', 'from')).toEqual({
      range: range('2026-10-20', ''),
      edge: 'to',
    });
    expect(pickCalendarRange(range('2026-10-05', '2026-10-11'), '2026-10-08', 'from')).toEqual({
      range: range('2026-10-08', '2026-10-11'),
      edge: 'to',
    });
  });

  // Открытый интервал «по дату»: нажата «По», начала нет.
  it('ставит только конец, когда нажата «По»', () => {
    expect(pickCalendarRange(range('', ''), '2026-10-11', 'to').range).toEqual(
      range('', '2026-10-11'),
    );
    expect(pickCalendarRange(range('', '2026-10-01'), '2026-10-11', 'to').range).toEqual(
      range('', '2026-10-11'),
    );
  });

  it('один день дважды — период в один день; кривая дата ничего не меняет', () => {
    expect(pickCalendarRange(range('2026-10-05', ''), '2026-10-05', 'to').range).toEqual(
      range('2026-10-05', '2026-10-05'),
    );
    expect(pickCalendarRange(range('2026-10-05', ''), 'x', 'to')).toEqual({
      range: range('2026-10-05', ''),
      edge: 'to',
    });
  });

  it('закрашивает границы и подсвечивает дни строго между ними', () => {
    const cells = buildCalendarMonthGrid({
      month: '2026-10',
      value: '2026-10-20',
      range: range('2026-10-05', '2026-10-11'),
      today: '2026-10-03',
    })
      .flat()
      .filter((cell) => cell !== null);
    const selected = cells.filter((cell) => cell.selected).map((cell) => cell.day);
    const inRange = cells.filter((cell) => cell.inRange).map((cell) => cell.day);

    // `value` в периоде не читается.
    expect(selected).toEqual([5, 11]);
    expect(inRange).toEqual([6, 7, 8, 9, 10]);
  });

  it('у открытого периода подсветки нет', () => {
    const cells = buildCalendarMonthGrid({
      month: '2026-10',
      value: '',
      range: range('2026-10-05', ''),
      today: '2026-10-03',
    }).flat();
    expect(cells.some((cell) => cell?.inRange)).toBe(false);
    expect(cells.filter((cell) => cell?.selected).map((cell) => cell?.day)).toEqual([5]);
  });

  it('красит день внутри периода подложкой, границу — заливкой', () => {
    expect(
      resolveCalendarDayView({ selected: false, inRange: true, today: false, past: false })
        .className,
    ).toBe(`${calendarClassNames.day} ${calendarClassNames.dayInRange}`);
    expect(
      resolveCalendarDayView({ selected: true, inRange: true, today: false, past: false })
        .className,
    ).toBe(`${calendarClassNames.day} ${calendarClassNames.daySelected}`);
  });

  it('даёт кнопкам тон muted и нажатую границу', () => {
    expect(resolveCalendarShortcutView({ tone: 'muted' }).className).toBe(
      `${calendarClassNames.shortcut} ${calendarClassNames.shortcutMuted}`,
    );
    expect(resolveCalendarShortcutView({ active: true }).className).toBe(
      `${calendarClassNames.shortcut} ${calendarClassNames.shortcutActive}`,
    );
  });
});
