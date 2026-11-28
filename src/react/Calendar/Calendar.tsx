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
  type CalendarRange,
  type CalendarRangeEdge,
  calendarMonthOf,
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
} from '../../core';
import type { CalendarBaseProps, CalendarProps, CalendarRangeProps } from './model/types';

/**
 * Календарь срока — содержимое поповера (прототип :1160–1179). Поверхность,
 * позицию и закрытие даёт поповер: календарь не слушает ни Esc, ни щелчок мимо.
 *
 * Сетка — APG grid: одна точка табуляции, стрелки ±1/±7 дня, Home/End — края
 * недели, PageUp/PageDown — месяц, выбор — Enter или пробел на кнопке дня.
 * Прошедшие дни выбираются (прототип :2664, `off: false`).
 *
 * `mode="range"` — период «С» — «По» (ADR-076, р. 1; TW-21.47): кнопки границ над
 * сеткой, границы закрашены, дни между ними — `--s2`. Клавиатура та же.
 */
export const Calendar: FC<CalendarProps | CalendarRangeProps> = (props) => {
  const { mode: _mode, value: _value, onChange: _onChange, shortcuts: _shortcuts, ...rest } = props;
  // `rangeEdgeLabel` есть только у периода — на корень он уйти не должен.
  const { rangeEdgeLabel: _rangeEdgeLabel, ...common } = rest as typeof rest & {
    rangeEdgeLabel?: unknown;
  };
  return <CalendarImpl {...common} selection={resolveSelection(props)} />;
};

/** Выбор в одном виде для обоих режимов: разбор объединения пропов — здесь, один раз. */
type CalendarSelection =
  | {
      mode: 'single';
      value: string;
      onChange: (value: string) => void;
      shortcuts: CalendarProps['shortcuts'];
    }
  | {
      mode: 'range';
      value: CalendarRange;
      onChange: (range: CalendarRange) => void;
      shortcuts: CalendarRangeProps['shortcuts'];
      rangeEdgeLabel: (edge: CalendarRangeEdge, date: string) => string;
    };

const resolveSelection = (props: CalendarProps | CalendarRangeProps): CalendarSelection =>
  props.mode === 'range'
    ? {
        mode: 'range',
        value: props.value,
        onChange: props.onChange,
        shortcuts: props.shortcuts,
        rangeEdgeLabel: props.rangeEdgeLabel,
      }
    : { mode: 'single', value: props.value, onChange: props.onChange, shortcuts: props.shortcuts };

type CalendarImplProps = CalendarBaseProps & { selection: CalendarSelection };

const CalendarImpl: FC<CalendarImplProps> = ({
  selection,
  today,
  month: monthProp,
  defaultMonth,
  onMonthChange,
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
  const range = selection.mode === 'range' ? normalizeCalendarRange(selection.value) : null;
  // Дата, от которой считать месяц и точку табуляции: в периоде — его начало.
  const anchor = range ? resolveCalendarRangeAnchor(range) : (selection.value as string);
  const [uncontrolledMonth, setUncontrolledMonth] = useState(
    () => defaultMonth ?? resolveCalendarMonth(anchor, today),
  );
  const rangeKey = range ? `${range.from}|${range.to}` : '';
  /**
   * Граница, которую поставит следующий выбор дня. На открытии и когда период
   * сменили снаружи (сброс фильтра) — по периоду: открытый «с 5 окт» ждёт конца.
   */
  const [edge, setEdge] = useState<CalendarRangeEdge>(() =>
    range ? resolveCalendarRangeEdge(range) : 'from',
  );
  /** Период, который календарь отдал сам: его возврат пропом граница не сбрасывает. */
  const emittedKey = useRef(rangeKey);
  useEffect(() => {
    // Ключ пустой только в одиночном режиме: у пустого периода он «|».
    if (rangeKey === '' || rangeKey === emittedKey.current) {
      return;
    }
    emittedKey.current = rangeKey;
    const [from = '', to = ''] = rangeKey.split('|');
    setEdge(resolveCalendarRangeEdge({ from, to }));
  }, [rangeKey]);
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
  const rows = buildCalendarMonthGrid({
    month,
    value: range ? '' : anchor,
    range: range ?? undefined,
    today,
  });
  const tabStop = resolveCalendarTabStop({ month, focusDate, value: anchor, today });

  const pickDay = (date: string): void => {
    if (selection.mode === 'single') {
      selection.onChange(date);
      return;
    }
    const pick = pickCalendarRange(selection.value, date, edge);
    emittedKey.current = `${pick.range.from}|${pick.range.to}`;
    setEdge(pick.edge);
    selection.onChange(pick.range);
  };

  const edgeButton = (which: CalendarRangeEdge) =>
    selection.mode === 'range' && range ? (
      <button
        key={which}
        type="button"
        className={resolveCalendarShortcutView({ active: edge === which }).className}
        aria-pressed={edge === which}
        onClick={() => setEdge(which)}
      >
        {selection.rangeEdgeLabel(which, range[which])}
      </button>
    ) : null;

  const shortcutButtons =
    selection.mode === 'range'
      ? (selection.shortcuts ?? []).map((shortcut) => (
          <button
            key={`${shortcut.label}|${shortcut.value.from}|${shortcut.value.to}`}
            type="button"
            className={resolveCalendarShortcutView({ tone: shortcut.tone }).className}
            onClick={() => {
              // Период целиком: граница — по нему, как на открытии.
              const next = normalizeCalendarRange(shortcut.value);
              emittedKey.current = `${next.from}|${next.to}`;
              setEdge(resolveCalendarRangeEdge(next));
              selection.onChange(next);
            }}
          >
            {shortcut.label}
          </button>
        ))
      : (selection.shortcuts ?? []).map((shortcut) => (
          <button
            key={`${shortcut.label}|${shortcut.value}`}
            type="button"
            className={resolveCalendarShortcutView({ tone: shortcut.tone }).className}
            onClick={() => selection.onChange(shortcut.value)}
          >
            {shortcut.label}
          </button>
        ));
  const showShortcutRow = selection.mode === 'range' || shortcutButtons.length > 0;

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
      {showShortcutRow ? (
        <div className={view.shortcutsClassName}>
          {/* Кнопки границ периода — первыми, как «С 5 окт», «По 11 окт» в TW-21.47. */}
          {edgeButton('from')}
          {edgeButton('to')}
          {shortcutButtons}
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
        // В периоде выбрано несколько дней: границы и всё между ними.
        aria-multiselectable={range ? true : undefined}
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
                // шаге стрелкой. В периоде выбраны границы и дни между ними.
                <div
                  key={cell.date}
                  role="gridcell"
                  aria-selected={cell.selected || cell.inRange || undefined}
                >
                  <button
                    type="button"
                    data-date={cell.date}
                    className={resolveCalendarDayView(cell).className}
                    tabIndex={cell.date === tabStop ? 0 : -1}
                    aria-label={dayLabel(cell.date)}
                    aria-current={cell.today ? 'date' : undefined}
                    onClick={() => pickDay(cell.date)}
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
