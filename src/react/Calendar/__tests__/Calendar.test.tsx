import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { calendarClassNames } from '../../../core';
import { Calendar } from '../Calendar';
import type { CalendarProps } from '../model/types';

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
const WEEKDAY_NAMES = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const MONTH_NAMES_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];
const TODAY = '2026-08-24';

/** Имя дня, как его соберёт потребитель: «24 августа 2026». */
const dayLabel = (date: string): string => {
  const [year, month, dayOfMonth] = date.split('-');
  return `${Number(dayOfMonth)} ${MONTH_NAMES_GENITIVE[Number(month) - 1]} ${year}`;
};

const renderCalendar = (props: Partial<CalendarProps> = {}) => {
  const onChange = vi.fn();
  const onMonthChange = vi.fn();
  const view = render(
    <Calendar
      value=""
      today={TODAY}
      monthNames={MONTH_NAMES}
      weekdayNames={WEEKDAY_NAMES}
      prevLabel="Предыдущий месяц"
      nextLabel="Следующий месяц"
      dayLabel={dayLabel}
      onChange={onChange}
      onMonthChange={onMonthChange}
      {...props}
    />,
  );
  return { ...view, onChange, onMonthChange };
};

/** Кнопка дня по доступному имени из `dayLabel`: «24 августа 2026». */
const day = (label: string) => screen.getByRole('button', { name: label });
const title = () => screen.getByRole('grid').getAttribute('aria-labelledby') ?? '';
const titleText = () => document.getElementById(title())?.textContent;
const focused = () => document.activeElement?.getAttribute('data-date');

describe('Calendar (react)', () => {
  it('opens on the month of the value', () => {
    renderCalendar({ value: '2026-10-05' });

    expect(titleText()).toBe('Октябрь 2026');
  });

  it('opens on the month of today without a value', () => {
    renderCalendar();

    expect(titleText()).toBe('Август 2026');
  });

  it('opens on defaultMonth when given', () => {
    renderCalendar({ defaultMonth: '2027-01' });

    expect(titleText()).toBe('Январь 2027');
  });

  it('lays the month out in weeks from Monday', () => {
    renderCalendar();
    const rows = within(screen.getByRole('grid')).getAllByRole('row');

    // Строка дней недели и шесть недель августа 2026.
    expect(rows).toHaveLength(7);
    expect(within(rows[0] as HTMLElement).getAllByRole('columnheader')).toHaveLength(7);
    for (const row of rows.slice(1)) {
      expect(within(row).getAllByRole('gridcell')).toHaveLength(7);
    }
    // 1 августа — суббота: пять пустых ячеек без кнопок перед ним.
    const firstWeek = within(rows[1] as HTMLElement).getAllByRole('gridcell');
    expect(firstWeek.slice(0, 5).every((cell) => cell.childElementCount === 0)).toBe(true);
    expect(within(firstWeek[5] as HTMLElement).getByRole('button')).toHaveTextContent('1');
  });

  it('marks the selected day on its gridcell', () => {
    renderCalendar({ value: '2026-08-12' });
    const selected = day('12 августа 2026');

    expect(selected.closest('[role="gridcell"]')).toHaveAttribute('aria-selected', 'true');
    // Как в примере APG: у невыбранных атрибута нет вовсе, иначе скринридер
    // объявляет «не выбрано» на каждом шаге стрелкой.
    expect(day('13 августа 2026').closest('[role="gridcell"]')).not.toHaveAttribute(
      'aria-selected',
    );
    expect(selected).not.toHaveAttribute('aria-selected');
    expect(selected).toHaveClass(calendarClassNames.daySelected);
  });

  it('marks today for assistive tech and visually', () => {
    renderCalendar();

    expect(day('24 августа 2026')).toHaveAttribute('aria-current', 'date');
    expect(day('24 августа 2026')).toHaveClass(calendarClassNames.dayToday);
    expect(day('25 августа 2026')).not.toHaveAttribute('aria-current');
  });

  it('picks a day on click', async () => {
    const user = userEvent.setup();
    const { onChange } = renderCalendar();

    await user.click(day('28 августа 2026'));

    expect(onChange).toHaveBeenCalledWith('2026-08-28');
  });

  // Решение владельца: срок в прошлом ставится — день только приглушён.
  it('lets a past day be picked', async () => {
    const user = userEvent.setup();
    const { onChange } = renderCalendar();
    const past = day('3 августа 2026');

    expect(past).toBeEnabled();
    expect(past).toHaveClass(calendarClassNames.dayPast);

    await user.click(past);

    expect(onChange).toHaveBeenCalledWith('2026-08-03');
  });

  it('applies shortcuts, including clearing the value', async () => {
    const user = userEvent.setup();
    const { onChange } = renderCalendar({
      value: '2026-08-28',
      shortcuts: [
        { label: 'Завтра', value: '2026-08-25' },
        { label: 'Убрать срок', value: '', tone: 'danger' },
      ],
    });

    await user.click(screen.getByRole('button', { name: 'Завтра' }));
    await user.click(screen.getByRole('button', { name: 'Убрать срок' }));

    expect(onChange.mock.calls).toEqual([['2026-08-25'], ['']]);
    expect(screen.getByRole('button', { name: 'Убрать срок' })).toHaveClass(
      calendarClassNames.shortcutDanger,
    );
  });

  it('drops the shortcut row when there are no shortcuts', () => {
    const { container } = renderCalendar();

    expect(container.querySelector(`.${calendarClassNames.shortcuts}`)).toBeNull();
  });

  it('pages months with the arrows across the year, keeping the value', async () => {
    const user = userEvent.setup();
    const { onChange, onMonthChange } = renderCalendar({ defaultMonth: '2026-01' });

    await user.click(screen.getByRole('button', { name: 'Предыдущий месяц' }));

    expect(titleText()).toBe('Декабрь 2025');
    expect(onMonthChange).toHaveBeenLastCalledWith('2025-12');

    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }));
    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }));

    expect(titleText()).toBe('Февраль 2026');
    expect(onChange).not.toHaveBeenCalled();
  });

  // Кривой месяц даёт пустую сетку; стрелка при нём не бросает RangeError из
  // обработчика и не шлёт наружу месяц, которого нет. Ошибку обработчика React
  // не пробрасывает из dispatchEvent, а сообщает событием error на window.
  it('does not page from an invalid month', () => {
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => {
      errors.push(event.error);
      event.preventDefault();
    };
    window.addEventListener('error', onError);
    try {
      const { onMonthChange } = renderCalendar({ month: '2026-13' });

      fireEvent.click(screen.getByRole('button', { name: 'Предыдущий месяц' }));
      fireEvent.click(screen.getByRole('button', { name: 'Следующий месяц' }));

      expect(errors).toEqual([]);
      expect(onMonthChange).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('error', onError);
    }
  });

  it('keeps a controlled month until the consumer moves it', async () => {
    const user = userEvent.setup();
    const { onMonthChange, rerender } = renderCalendar({ month: '2026-08' });

    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }));

    expect(onMonthChange).toHaveBeenCalledWith('2026-09');
    expect(titleText()).toBe('Август 2026');

    rerender(
      <Calendar
        value=""
        today={TODAY}
        monthNames={MONTH_NAMES}
        weekdayNames={WEEKDAY_NAMES}
        prevLabel="Предыдущий месяц"
        nextLabel="Следующий месяц"
        dayLabel={dayLabel}
        onChange={() => {}}
        month="2026-10"
      />,
    );

    expect(titleText()).toBe('Октябрь 2026');
  });

  // Точка табуляции едет за фокусом и тогда, когда день выбрали мышью: Tab
  // обратно в сетку вернёт туда, где пользователь был, а не к выбранному дню.
  it('moves the tab stop to a day focused by click', async () => {
    const user = userEvent.setup();
    renderCalendar({ value: '2026-08-12' });

    await user.click(day('20 августа 2026'));

    expect(day('20 августа 2026').tabIndex).toBe(0);
    expect(day('12 августа 2026').tabIndex).toBe(-1);
  });

  it('keeps a single tab stop in the grid, on the selected day', () => {
    renderCalendar({ value: '2026-08-12' });
    const stops = within(screen.getByRole('grid'))
      .getAllByRole('button')
      .filter((button) => button.tabIndex === 0);

    expect(stops).toEqual([day('12 августа 2026')]);
  });

  it('puts the tab stop on today without a value and on the 1st in another month', async () => {
    const user = userEvent.setup();
    renderCalendar();

    expect(day('24 августа 2026').tabIndex).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Следующий месяц' }));

    expect(day('1 сентября 2026').tabIndex).toBe(0);
  });

  it('enters the grid with one Tab and leaves it with the next', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Calendar
          value="2026-08-12"
          today={TODAY}
          monthNames={MONTH_NAMES}
          weekdayNames={WEEKDAY_NAMES}
          prevLabel="Предыдущий месяц"
          nextLabel="Следующий месяц"
          dayLabel={dayLabel}
          onChange={() => {}}
        />
        <button type="button">после</button>
      </>,
    );

    await user.tab();
    await user.tab();
    await user.tab();

    expect(focused()).toBe('2026-08-12');

    await user.tab();

    expect(document.activeElement).toHaveTextContent('после');
  });

  it('moves focus by a day and a week with the arrows', async () => {
    const user = userEvent.setup();
    renderCalendar({ value: '2026-08-12' });
    day('12 августа 2026').focus();

    await user.keyboard('{ArrowRight}');
    expect(focused()).toBe('2026-08-13');
    await user.keyboard('{ArrowDown}');
    expect(focused()).toBe('2026-08-20');
    await user.keyboard('{ArrowLeft}');
    expect(focused()).toBe('2026-08-19');
    await user.keyboard('{ArrowUp}');
    expect(focused()).toBe('2026-08-12');
    // Точка табуляции едет за фокусом: вернёшься Tab — окажешься здесь же.
    expect(day('12 августа 2026').tabIndex).toBe(0);
  });

  it('jumps to the edges of the week with Home and End', async () => {
    const user = userEvent.setup();
    renderCalendar({ value: '2026-08-12' });
    day('12 августа 2026').focus();

    await user.keyboard('{Home}');
    expect(focused()).toBe('2026-08-10');
    await user.keyboard('{End}');
    expect(focused()).toBe('2026-08-16');
  });

  it('pages a month with PageUp and PageDown and keeps focus on the day', async () => {
    const user = userEvent.setup();
    const { onMonthChange } = renderCalendar({ value: '2026-08-31' });
    day('31 августа 2026').focus();

    await user.keyboard('{PageDown}');

    expect(titleText()).toBe('Сентябрь 2026');
    expect(focused()).toBe('2026-09-30');
    expect(onMonthChange).toHaveBeenLastCalledWith('2026-09');

    await user.keyboard('{PageUp}');

    expect(titleText()).toBe('Август 2026');
    expect(focused()).toBe('2026-08-30');
  });

  it('flips the month when an arrow crosses its edge', async () => {
    const user = userEvent.setup();
    renderCalendar({ value: '2026-08-31' });
    day('31 августа 2026').focus();

    await user.keyboard('{ArrowRight}');

    expect(titleText()).toBe('Сентябрь 2026');
    expect(focused()).toBe('2026-09-01');
  });

  it('picks the focused day with Enter and Space', async () => {
    const user = userEvent.setup();
    const { onChange } = renderCalendar({ value: '2026-08-12' });
    day('12 августа 2026').focus();

    await user.keyboard('{ArrowRight}{Enter}');
    await user.keyboard('{ArrowRight}[Space]');

    expect(onChange.mock.calls).toEqual([['2026-08-13'], ['2026-08-14']]);
  });

  // Навигацию сетка забирает себе, чтобы не прокрутить страницу под поповером.
  // Esc — не её: обработанный Esc шторка пропускает (1674fde), и поповер
  // остался бы открытым, а шторка — нет.
  it('claims navigation keys and leaves Escape to the popover', () => {
    renderCalendar({ value: '2026-08-12' });
    const target = day('12 августа 2026');

    expect(fireEvent.keyDown(target, { key: 'ArrowDown' })).toBe(false);
    expect(fireEvent.keyDown(target, { key: 'PageDown' })).toBe(false);
    expect(fireEvent.keyDown(target, { key: 'Escape' })).toBe(true);
    expect(fireEvent.keyDown(target, { key: 'Tab' })).toBe(true);
  });

  // По APG Shift+PageUp/PageDown листает год, а решение владельца — только
  // месяц: сочетание остаётся браузеру, месяц за год не выдаётся.
  it('leaves Shift combinations to the browser', () => {
    const { onMonthChange } = renderCalendar({ value: '2026-08-12' });
    const target = day('12 августа 2026');

    expect(fireEvent.keyDown(target, { key: 'PageDown', shiftKey: true })).toBe(true);
    expect(fireEvent.keyDown(target, { key: 'ArrowRight', shiftKey: true })).toBe(true);
    expect(titleText()).toBe('Август 2026');
    expect(onMonthChange).not.toHaveBeenCalled();
  });

  it('names days with dayLabel', () => {
    renderCalendar({ dayLabel: (date) => `срок ${date}` });

    expect(screen.getByRole('button', { name: 'срок 2026-08-24' })).toBeInTheDocument();
  });

  // Грамматичную дату из именительных `monthNames` кит не соберёт — имя дня
  // обязан дать потребитель. Проверяет typecheck: необязательный проп здесь упадёт.
  it('requires dayLabel', () => {
    expectTypeOf<Pick<CalendarProps, 'dayLabel'>>().toEqualTypeOf<{
      dayLabel: (date: string) => string;
    }>();
  });

  // Сетку называет подпись месяца, и листание объявляется через неё.
  it('labels the grid with the month title, which is a live region', () => {
    renderCalendar();
    const monthTitle = screen.getByText('Август 2026');

    expect(monthTitle.id).not.toBe('');
    expect(screen.getByRole('grid')).toHaveAttribute('aria-labelledby', monthTitle.id);
    expect(monthTitle).toHaveAttribute('aria-live', 'polite');
  });

  it('forwards ref, className and attributes to the root', () => {
    const ref = createRef<HTMLDivElement>();
    renderCalendar({
      ref,
      className: 'due-picker',
      'aria-label': 'Срок',
    } as Partial<CalendarProps>);

    expect(ref.current).toHaveClass(calendarClassNames.root, 'due-picker');
    expect(ref.current).toHaveAttribute('aria-label', 'Срок');
  });
});
