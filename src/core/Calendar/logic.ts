import { calendarClassNames } from './classNames';
import type {
  CalendarDayView,
  CalendarDayViewInput,
  CalendarGridCell,
  CalendarGridInput,
  CalendarKeyInput,
  CalendarShortcutView,
  CalendarShortcutViewInput,
  CalendarTabStopInput,
  CalendarView,
  CalendarViewInput,
} from './model/types';
import {
  addCalendarDays,
  addCalendarMonths,
  calendarDaysInMonth,
  calendarMonthOf,
  calendarWeekday,
  formatCalendarDate,
  isCalendarDate,
  parseCalendarMonth,
  shiftCalendarDateByMonths,
} from './utils/calendarDate';

const DAYS_IN_WEEK = 7;

/**
 * Атрибут кнопки дня с её датой. По нему адаптеры находят день под событием
 * клавиатуры и фокуса и кнопку, на которую перевести фокус после листания.
 */
export const CALENDAR_DATE_ATTRIBUTE = 'data-date';

/** Дата дня, внутри кнопки которого случилось событие; `null` — событие не на дне. */
export const readCalendarEventDate = (target: EventTarget | null): string | null => {
  if (typeof Element === 'undefined' || !(target instanceof Element)) {
    return null;
  }
  return (
    target.closest(`[${CALENDAR_DATE_ATTRIBUTE}]`)?.getAttribute(CALENDAR_DATE_ATTRIBUTE) ?? null
  );
};

/**
 * Перевести фокус на кнопку дня. Зовётся после перерисовки: день соседнего
 * месяца появляется в сетке только тогда. `false` — такого дня в сетке нет
 * (управляемый `month` потребитель не сдвинул).
 */
export const focusCalendarDay = (grid: ParentNode | null, date: string): boolean => {
  const button = grid?.querySelector<HTMLElement>(`[${CALENDAR_DATE_ATTRIBUTE}="${date}"]`);
  if (!button) {
    return false;
  }
  button.focus();
  return true;
};

export const resolveCalendarView = ({ className }: CalendarViewInput): CalendarView => ({
  className: [calendarClassNames.root, className].filter(Boolean).join(' '),
  shortcutsClassName: calendarClassNames.shortcuts,
  headerClassName: calendarClassNames.header,
  navClassName: calendarClassNames.nav,
  titleClassName: calendarClassNames.title,
  gridClassName: calendarClassNames.grid,
  rowClassName: calendarClassNames.row,
  weekdayClassName: calendarClassNames.weekday,
});

export const resolveCalendarShortcutView = ({
  tone = 'default',
}: CalendarShortcutViewInput): CalendarShortcutView => ({
  className: [
    calendarClassNames.shortcut,
    tone === 'danger' ? calendarClassNames.shortcutDanger : '',
  ]
    .filter(Boolean)
    .join(' '),
});

/**
 * Вид дня (прототип :2663–2664). Выбранный побеждает: заливка без рамки
 * «сегодня» (там `bc` берёт `--accT` только при `isTod && !isSel`) и цвет
 * `--accInk` вместо приглушённого прошедшего. Сегодняшний день прошедшим не
 * бывает — `past` там строго меньше.
 */
export const resolveCalendarDayView = ({
  selected,
  today,
  past,
}: CalendarDayViewInput): CalendarDayView => ({
  className: [
    calendarClassNames.day,
    selected ? calendarClassNames.daySelected : '',
    today && !selected ? calendarClassNames.dayToday : '',
    past && !selected ? calendarClassNames.dayPast : '',
  ]
    .filter(Boolean)
    .join(' '),
});

/**
 * Месяц, который календарь показывает, пока потребитель не задал свой: месяц
 * выбранной даты, а без неё — сегодняшний (прототип :2631–2632).
 *
 * Прототип ставит его при КАЖДОМ открытии поповера. Календарь, который
 * монтируется вместе с поповером, ведёт себя так же сам; тот, что живёт
 * постоянно, сбрасывает месяц через управляемый `month`.
 */
export const resolveCalendarMonth = (value: string, today: string): string =>
  calendarMonthOf(isCalendarDate(value) ? value : today);

/**
 * Месяц, куда листает стрелка ‹ › (прототип :2698–2699). `null` — показываемый
 * месяц невалиден (кривой `month`, `defaultMonth` или `today`): сетка тогда
 * пустая, и стрелка ничего не делает, а не роняет обработчик `RangeError` из
 * `addCalendarMonths`.
 */
export const resolveCalendarNavMonth = (month: string, delta: number): string | null =>
  parseCalendarMonth(month) ? addCalendarMonths(month, delta) : null;

/**
 * Сетка месяца неделями с понедельника (прототип :2658–2666).
 *
 * До 1-го числа — `lead` пустых ячеек: `(getDay(1-го) + 6) % 7` в прототипе,
 * здесь `calendarWeekday` сразу считает с понедельника. Хвост добит пустыми до
 * кратного семи (:2666). Строк 4–6, по месяцу.
 *
 * Прошедший день — раньше `today` по строке (`k < todK`, :2663): у ключей
 * «YYYY-MM-DD» порядок строк совпадает с порядком дат.
 *
 * Невалидный месяц — пустая сетка, а не исключение: календарь внутри шторки не
 * должен ронять её из-за кривого пропа.
 */
export const buildCalendarMonthGrid = ({
  month,
  value,
  today,
}: CalendarGridInput): CalendarGridCell[][] => {
  const parts = parseCalendarMonth(month);
  if (!parts) {
    return [];
  }
  const todayKey = isCalendarDate(today) ? today : '';
  const lead = calendarWeekday(formatCalendarDate(parts.year, parts.month, 1));
  const cells: CalendarGridCell[] = Array.from({ length: lead }, () => null);
  const total = calendarDaysInMonth(parts.year, parts.month);
  for (let day = 1; day <= total; day += 1) {
    const date = formatCalendarDate(parts.year, parts.month, day);
    cells.push({
      date,
      day,
      selected: date === value,
      today: date === todayKey,
      past: todayKey !== '' && date < todayKey,
    });
  }
  while (cells.length % DAYS_IN_WEEK !== 0) {
    cells.push(null);
  }
  const rows: CalendarGridCell[][] = [];
  for (let start = 0; start < cells.length; start += DAYS_IN_WEEK) {
    rows.push(cells.slice(start, start + DAYS_IN_WEEK));
  }
  return rows;
};

/**
 * Единственный день сетки, достижимый Tab (roving tabindex по APG): остальные
 * листаются стрелками.
 *
 * Порядок: день, где фокус стоял последним, → выбранный → сегодня → 1-е число.
 * Каждый — только если он в показываемом месяце: после листания стрелкой ‹ ›
 * прежний день остался в другом месяце, и точка табуляции не должна исчезнуть
 * из сетки вместе с ним.
 */
export const resolveCalendarTabStop = ({
  month,
  focusDate,
  value,
  today,
}: CalendarTabStopInput): string => {
  for (const candidate of [focusDate, value, today]) {
    if (candidate && isCalendarDate(candidate) && calendarMonthOf(candidate) === month) {
      return candidate;
    }
  }
  return `${month}-01`;
};

/**
 * Куда уводит клавиша фокус с дня `date` — сетка дат по APG (решение
 * владельца): стрелки ±1 и ±7 дней, Home/End — начало и конец недели
 * (пн и вс), PageUp/PageDown — тот же день соседнего месяца. `null` — клавиша
 * не наша, и событие остаётся тому, кто выше: Esc, Tab, Enter и пробел
 * календарь не трогает (выбор даёт сама кнопка дня).
 *
 * С Alt, Ctrl и Cmd клавиша тоже не наша: это сочетания браузера и системы
 * (Alt+← — назад по истории), и перехватывать их сетка не вправе. С Shift — тоже:
 * по APG Shift+PageUp/PageDown листает год, а решение владельца покрывает
 * только месяц. Пока год не решён, сетка сочетание не забирает, чтобы не
 * выдавать листание месяца за годовое.
 */
export const resolveCalendarKeyTarget = (date: string, input: CalendarKeyInput): string | null => {
  if (input.altKey || input.ctrlKey || input.metaKey || input.shiftKey || !isCalendarDate(date)) {
    return null;
  }
  switch (input.key) {
    case 'ArrowLeft':
      return addCalendarDays(date, -1);
    case 'ArrowRight':
      return addCalendarDays(date, 1);
    case 'ArrowUp':
      return addCalendarDays(date, -DAYS_IN_WEEK);
    case 'ArrowDown':
      return addCalendarDays(date, DAYS_IN_WEEK);
    case 'Home':
      return addCalendarDays(date, -calendarWeekday(date));
    case 'End':
      return addCalendarDays(date, DAYS_IN_WEEK - 1 - calendarWeekday(date));
    case 'PageUp':
      return shiftCalendarDateByMonths(date, -1);
    case 'PageDown':
      return shiftCalendarDateByMonths(date, 1);
    default:
      return null;
  }
};

/**
 * Подпись месяца: «Август 2026» — название в именительном падеже и год
 * (прототип :2697, названия MONF :2622). Названия приходят пропом: кит без i18n.
 */
export const formatCalendarTitle = (month: string, monthNames: readonly string[]): string => {
  const parts = parseCalendarMonth(month);
  if (!parts) {
    return '';
  }
  return `${monthNames[parts.month - 1] ?? ''} ${parts.year}`.trim();
};
