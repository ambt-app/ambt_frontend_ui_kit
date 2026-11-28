import { calendarClassNames } from './classNames';
import type {
  CalendarDayView,
  CalendarDayViewInput,
  CalendarGridCell,
  CalendarGridInput,
  CalendarKeyInput,
  CalendarRange,
  CalendarRangeEdge,
  CalendarRangePick,
  CalendarShortcutTone,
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

const shortcutToneClass: Record<CalendarShortcutTone, string> = {
  default: '',
  danger: calendarClassNames.shortcutDanger,
  muted: calendarClassNames.shortcutMuted,
};

export const resolveCalendarShortcutView = ({
  tone = 'default',
  active = false,
}: CalendarShortcutViewInput): CalendarShortcutView => ({
  className: [
    calendarClassNames.shortcut,
    shortcutToneClass[tone],
    active ? calendarClassNames.shortcutActive : '',
  ]
    .filter(Boolean)
    .join(' '),
});

/**
 * Вид дня (прототип :2663–2664). Выбранный побеждает: заливка без рамки
 * «сегодня» (там `bc` берёт `--accT` только при `isTod && !isSel`) и цвет
 * `--accInk` вместо приглушённого прошедшего. Сегодняшний день прошедшим не
 * бывает — `past` там строго меньше.
 *
 * День внутри периода — подложка `--s2` (TW-21.47, PopoverPanel `inR`); граница
 * периода — тот же выбранный, и подложку не берёт. Рамка «сегодня» и цвет
 * прошедшего у дня внутри периода остаются, как в кадре.
 */
export const resolveCalendarDayView = ({
  selected,
  inRange = false,
  today,
  past,
}: CalendarDayViewInput): CalendarDayView => ({
  className: [
    calendarClassNames.day,
    selected ? calendarClassNames.daySelected : '',
    inRange && !selected ? calendarClassNames.dayInRange : '',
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
  range,
  today,
}: CalendarGridInput): CalendarGridCell[][] => {
  const parts = parseCalendarMonth(month);
  if (!parts) {
    return [];
  }
  const todayKey = isCalendarDate(today) ? today : '';
  const bounds = range ? normalizeCalendarRange(range) : null;
  const isSelected = (date: string): boolean =>
    bounds ? date === bounds.from || date === bounds.to : date === value;
  // Подсветка — только у закрытого периода: у открытого «с 5 окт» дней «между»
  // нет, конец не выбран.
  const isInRange = (date: string): boolean =>
    bounds !== null &&
    bounds.from !== '' &&
    bounds.to !== '' &&
    date > bounds.from &&
    date < bounds.to;
  const lead = calendarWeekday(formatCalendarDate(parts.year, parts.month, 1));
  const cells: CalendarGridCell[] = Array.from({ length: lead }, () => null);
  const total = calendarDaysInMonth(parts.year, parts.month);
  for (let day = 1; day <= total; day += 1) {
    const date = formatCalendarDate(parts.year, parts.month, day);
    cells.push({
      date,
      day,
      selected: isSelected(date),
      inRange: isInRange(date),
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
 * Период с проверенными границами: кривая граница (не «YYYY-MM-DD») — открытая,
 * перепутанные местами — переставлены. Календарь внутри шторки не должен ронять
 * её из-за кривого пропа, а подсветка «между» без порядка границ пустая.
 */
export const normalizeCalendarRange = ({ from, to }: CalendarRange): CalendarRange => {
  const start = isCalendarDate(from) ? from : '';
  const end = isCalendarDate(to) ? to : '';
  return start !== '' && end !== '' && start > end
    ? { from: end, to: start }
    : { from: start, to: end };
};

/**
 * Дата, от которой периоду считать показываемый месяц и точку табуляции:
 * начало, без него — конец, без обоих — `''` (тогда — сегодня).
 */
export const resolveCalendarRangeAnchor = (range: CalendarRange): string => {
  const { from, to } = normalizeCalendarRange(range);
  return from || to;
};

/**
 * Граница, которую нажмёт календарь, когда период пришёл снаружи (открытие,
 * «Сбросить», сброс фильтра потребителем): открытый «с 5 окт» ждёт конца — «По»,
 * остальные начинают с «С». Нажатие кнопки границы человеком этим не
 * перекрывается: «По» у пустого периода даёт период «по дату».
 */
export const resolveCalendarRangeEdge = (range: CalendarRange): CalendarRangeEdge => {
  const { from, to } = normalizeCalendarRange(range);
  return from !== '' && to === '' ? 'to' : 'from';
};

/**
 * Выбор дня в периоде (ADR-076, р. 1: две даты включительно, одна — открытый
 * интервал). День ставит границу `edge`:
 * - «С»: начало — этот день; конец остаётся, если он не раньше, иначе снимается
 *   (период «с 12» при конце «по 11» не бывает). Дальше — «По»;
 * - «По»: конец — этот день; если он раньше начала, границы меняются местами —
 *   выбранное раньше начало становится концом. Дальше — «С».
 *
 * Так два выбора подряд дают закрытый период, а нажатая «По» без начала — период
 * «по 11 окт» без начала. Один и тот же день дважды — период в один день.
 */
export const pickCalendarRange = (
  range: CalendarRange,
  date: string,
  edge: CalendarRangeEdge,
): CalendarRangePick => {
  const current = normalizeCalendarRange(range);
  if (!isCalendarDate(date)) {
    return { range: current, edge };
  }
  if (edge === 'from') {
    return {
      range: { from: date, to: current.to !== '' && current.to < date ? '' : current.to },
      edge: 'to',
    };
  }
  return {
    range:
      current.from !== '' && date < current.from
        ? { from: date, to: current.from }
        : { from: current.from, to: date },
    edge: 'from',
  };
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
