// biome-ignore-all lint/a11y/useSemanticElements: сетка дат — CSS grid без таблицы (прототип :1171); table/tr/td с переопределённым display браузеры лишают табличной семантики, поэтому роли grid/row/gridcell стоят явно
// biome-ignore-all lint/a11y/useFocusableInteractive: по APG фокус в сетке дат несёт кнопка дня внутри gridcell (roving tabindex), а не сама ячейка, строка или заголовок колонки
import {
  type FC,
  type FocusEvent,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  buildCalendarMonthGrid,
  calendarMonthOf,
  focusCalendarDay,
  formatCalendarTitle,
  readCalendarEventDate,
  resolveCalendarDayView,
  resolveCalendarKeyTarget,
  resolveCalendarMonth,
  resolveCalendarNavMonth,
  resolveCalendarShortcutView,
  resolveCalendarTabStop,
  resolveCalendarView,
} from '../../core';
import type { CalendarProps } from './model/types';

/**
 * Календарь срока — содержимое поповера (прототип :1160–1179). Поверхность,
 * позицию и закрытие даёт поповер: календарь не слушает ни Esc, ни щелчок мимо.
 *
 * Сетка — APG grid: одна точка табуляции, стрелки ±1/±7 дня, Home/End — края
 * недели, PageUp/PageDown — месяц, выбор — Enter или пробел на кнопке дня.
 * Прошедшие дни выбираются (прототип :2664, `off: false`).
 */
export const Calendar: FC<CalendarProps> = ({
  value,
  onChange,
  today,
  month: monthProp,
  defaultMonth,
  onMonthChange,
  shortcuts = [],
  monthNames,
  weekdayNames,
  prevLabel,
  nextLabel,
  dayLabel,
  className,
  ref,
  ...rest
}) => {
  const titleId = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const [uncontrolledMonth, setUncontrolledMonth] = useState(
    () => defaultMonth ?? resolveCalendarMonth(value, today),
  );
  const month = monthProp ?? uncontrolledMonth;
  /** День, где фокус стоял последним: на нём точка табуляции сетки. */
  const [focusDate, setFocusDate] = useState<string | null>(null);
  /**
   * Номер клавиатурного перехода. Эффект фокуса бежит по нему, а не по дате:
   * день соседнего месяца появляется в сетке только после перерисовки, а
   * повторный переход на ту же дату (управляемый месяц не сдвинулся) без
   * счётчика не дал бы эффекту повода сработать.
   */
  const [focusRequest, setFocusRequest] = useState(0);

  const view = resolveCalendarView({ className });
  const rows = buildCalendarMonthGrid({ month, value, today });
  const tabStop = resolveCalendarTabStop({ month, focusDate, value, today });

  useEffect(() => {
    if (focusRequest === 0 || focusDate === null) {
      return;
    }
    focusCalendarDay(gridRef.current, focusDate);
  }, [focusRequest, focusDate]);

  const changeMonth = (next: string): void => {
    if (monthProp === undefined) {
      setUncontrolledMonth(next);
    }
    onMonthChange?.(next);
  };

  const pageMonth = (delta: number): void => {
    const next = resolveCalendarNavMonth(month, delta);
    if (next !== null) {
      changeMonth(next);
    }
  };

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const from = readCalendarEventDate(event.target);
    if (from === null) {
      return;
    }
    const next = resolveCalendarKeyTarget(from, event);
    if (next === null) {
      return;
    }
    // Стрелки и PageUp/PageDown иначе прокрутили бы то, что под поповером.
    event.preventDefault();
    if (next === from) {
      return;
    }
    const nextMonth = calendarMonthOf(next);
    if (nextMonth !== month) {
      changeMonth(nextMonth);
    }
    setFocusDate(next);
    setFocusRequest((count) => count + 1);
  };

  // Фокус пришёл на день мышью или Tab — точка табуляции едет за ним.
  const onGridFocus = (event: FocusEvent<HTMLDivElement>): void => {
    const date = readCalendarEventDate(event.target);
    if (date !== null) {
      setFocusDate(date);
    }
  };

  return (
    <div {...rest} ref={ref} className={view.className}>
      {shortcuts.length > 0 ? (
        <div className={view.shortcutsClassName}>
          {shortcuts.map((shortcut) => (
            <button
              key={`${shortcut.label}|${shortcut.value}`}
              type="button"
              className={resolveCalendarShortcutView({ tone: shortcut.tone }).className}
              onClick={() => onChange(shortcut.value)}
            >
              {shortcut.label}
            </button>
          ))}
        </div>
      ) : null}

      <div className={view.headerClassName}>
        <button
          type="button"
          className={view.navClassName}
          aria-label={prevLabel}
          onClick={() => pageMonth(-1)}
        >
          <span aria-hidden="true">‹</span>
        </button>
        {/* Листание стрелкой меняет только подпись — её и объявляет скринридер. */}
        <span id={titleId} className={view.titleClassName} aria-live="polite">
          {formatCalendarTitle(month, monthNames)}
        </span>
        <button
          type="button"
          className={view.navClassName}
          aria-label={nextLabel}
          onClick={() => pageMonth(1)}
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <div
        ref={gridRef}
        role="grid"
        aria-labelledby={titleId}
        className={view.gridClassName}
        onKeyDown={onGridKeyDown}
        onFocus={onGridFocus}
      >
        {/* Строки только для доступности: в раскладке их нет (display: contents, прототип :1171). */}
        <div role="row" className={view.rowClassName}>
          {weekdayNames.map((name, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: подписи вправе совпадать («S» у субботы и воскресенья), колонка и есть их идентичность
              key={index}
              role="columnheader"
              className={view.weekdayClassName}
            >
              {name}
            </span>
          ))}
        </div>
        {rows.map((row, rowIndex) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: неделя месяца — это её номер, другой идентичности у строки нет
          <div key={rowIndex} role="row" className={view.rowClassName}>
            {row.map((cell, cellIndex) =>
              cell === null ? (
                // Пустая ячейка до 1-го или после последнего: у grid в каждой
                // строке семь ячеек, кнопки в ней нет.
                // biome-ignore lint/suspicious/noArrayIndexKey: пустые ячейки неразличимы, их место в неделе и есть идентичность
                <div key={cellIndex} role="gridcell" />
              ) : (
                // aria-selected — только у выбранного дня, как в примере APG: с
                // «false» на остальных скринридер твердит «не выбрано» на каждом
                // шаге стрелкой.
                <div key={cell.date} role="gridcell" aria-selected={cell.selected || undefined}>
                  <button
                    type="button"
                    data-date={cell.date}
                    className={resolveCalendarDayView(cell).className}
                    tabIndex={cell.date === tabStop ? 0 : -1}
                    aria-label={dayLabel(cell.date)}
                    aria-current={cell.today ? 'date' : undefined}
                    onClick={() => onChange(cell.date)}
                  >
                    {cell.day}
                  </button>
                </div>
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
