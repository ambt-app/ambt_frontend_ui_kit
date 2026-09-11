import userEvent from '@testing-library/user-event';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, expectTypeOf, it } from 'vitest';
import { calendarClassNames } from '../../../core';
import Calendar from '../Calendar.vue';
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
  const [year, month, day] = date.split('-');
  return `${Number(day)} ${MONTH_NAMES_GENITIVE[Number(month) - 1]} ${year}`;
};

const mountCalendar = (
  props: Partial<CalendarProps> = {},
  attrs: Record<string, unknown> = {},
  errorHandler?: (error: unknown) => void,
) =>
  mount(Calendar, {
    props: {
      modelValue: '',
      today: TODAY,
      monthNames: MONTH_NAMES,
      weekdayNames: WEEKDAY_NAMES,
      prevLabel: 'Предыдущий месяц',
      nextLabel: 'Следующий месяц',
      dayLabel,
      ...props,
    },
    attrs,
    attachTo: document.body,
    global: errorHandler ? { config: { errorHandler } } : {},
  });

type Wrapper = ReturnType<typeof mountCalendar>;

// Календарь смонтирован в body (фокус без документа не работает). Ручной
// `unmount()` в конце теста не доходит, если тест упал раньше, — и Tab
// следующего теста шёл бы сначала по кнопкам чужого календаря.
enableAutoUnmount(afterEach);

const day = (wrapper: Wrapper, date: string) => wrapper.get(`[data-date="${date}"]`);
const titleText = (wrapper: Wrapper) => wrapper.get(`.${calendarClassNames.title}`).text();
const focused = () => document.activeElement?.getAttribute('data-date');
const press = async (wrapper: Wrapper, date: string, key: string) => {
  await day(wrapper, date).trigger('keydown', { key });
  await flushPromises();
};

describe('Calendar (vue)', () => {
  it('opens on the month of the value', () => {
    const wrapper = mountCalendar({ modelValue: '2026-10-05' });

    expect(titleText(wrapper)).toBe('Октябрь 2026');
  });

  it('opens on the month of today without a value', () => {
    const wrapper = mountCalendar();

    expect(titleText(wrapper)).toBe('Август 2026');
  });

  it('opens on defaultMonth when given', () => {
    const wrapper = mountCalendar({ defaultMonth: '2027-01' });

    expect(titleText(wrapper)).toBe('Январь 2027');
  });

  it('lays the month out in weeks from Monday', () => {
    const wrapper = mountCalendar();
    const rows = wrapper.findAll('[role="row"]');

    // Строка дней недели и шесть недель августа 2026.
    expect(rows).toHaveLength(7);
    expect(rows[0]?.findAll('[role="columnheader"]')).toHaveLength(7);
    for (const row of rows.slice(1)) {
      expect(row.findAll('[role="gridcell"]')).toHaveLength(7);
    }
    // 1 августа — суббота: пять пустых ячеек без кнопок перед ним.
    const firstWeek = rows[1]?.findAll('[role="gridcell"]') ?? [];
    expect(firstWeek.slice(0, 5).every((cell) => cell.element.childElementCount === 0)).toBe(true);
    expect(firstWeek[5]?.get('button').text()).toBe('1');
  });

  it('marks the selected day on its gridcell', () => {
    const wrapper = mountCalendar({ modelValue: '2026-08-12' });
    const selected = day(wrapper, '2026-08-12');

    expect(selected.element.closest('[role="gridcell"]')?.getAttribute('aria-selected')).toBe(
      'true',
    );
    // Как в примере APG: у невыбранных атрибута нет вовсе, иначе скринридер
    // объявляет «не выбрано» на каждом шаге стрелкой.
    expect(
      day(wrapper, '2026-08-13')
        .element.closest('[role="gridcell"]')
        ?.hasAttribute('aria-selected'),
    ).toBe(false);
    expect(selected.attributes('aria-selected')).toBeUndefined();
    expect(selected.classes()).toContain(calendarClassNames.daySelected);
  });

  it('marks today for assistive tech and visually', () => {
    const wrapper = mountCalendar();

    expect(day(wrapper, TODAY).attributes('aria-current')).toBe('date');
    expect(day(wrapper, TODAY).classes()).toContain(calendarClassNames.dayToday);
    expect(day(wrapper, '2026-08-25').attributes('aria-current')).toBeUndefined();
  });

  it('picks a day on click', async () => {
    const wrapper = mountCalendar();

    await day(wrapper, '2026-08-28').trigger('click');

    expect(wrapper.emitted('update:modelValue')).toEqual([['2026-08-28']]);
  });

  // Решение владельца: срок в прошлом ставится — день только приглушён.
  it('lets a past day be picked', async () => {
    const wrapper = mountCalendar();
    const past = day(wrapper, '2026-08-03');

    expect(past.attributes('disabled')).toBeUndefined();
    expect(past.classes()).toContain(calendarClassNames.dayPast);

    await past.trigger('click');

    expect(wrapper.emitted('update:modelValue')).toEqual([['2026-08-03']]);
  });

  it('applies shortcuts, including clearing the value', async () => {
    const wrapper = mountCalendar({
      modelValue: '2026-08-28',
      shortcuts: [
        { label: 'Завтра', value: '2026-08-25' },
        { label: 'Убрать срок', value: '', tone: 'danger' },
      ],
    });
    const [tomorrow, clear] = wrapper.findAll(`.${calendarClassNames.shortcut}`);

    await tomorrow?.trigger('click');
    await clear?.trigger('click');

    expect(wrapper.emitted('update:modelValue')).toEqual([['2026-08-25'], ['']]);
    expect(clear?.text()).toBe('Убрать срок');
    expect(clear?.classes()).toContain(calendarClassNames.shortcutDanger);
  });

  it('drops the shortcut row when there are no shortcuts', () => {
    const wrapper = mountCalendar();

    expect(wrapper.find(`.${calendarClassNames.shortcuts}`).exists()).toBe(false);
  });

  it('pages months with the arrows across the year, keeping the value', async () => {
    const wrapper = mountCalendar({ defaultMonth: '2026-01' });
    const [prev, next] = wrapper.findAll(`.${calendarClassNames.nav}`);

    expect(prev?.attributes('aria-label')).toBe('Предыдущий месяц');
    await prev?.trigger('click');

    expect(titleText(wrapper)).toBe('Декабрь 2025');
    expect(wrapper.emitted('update:month')).toEqual([['2025-12']]);

    await next?.trigger('click');
    await next?.trigger('click');

    expect(titleText(wrapper)).toBe('Февраль 2026');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  // Кривой месяц даёт пустую сетку; стрелка при нём не бросает RangeError из
  // обработчика и не шлёт наружу месяц, которого нет.
  it('does not page from an invalid month', async () => {
    const errors: unknown[] = [];
    const wrapper = mountCalendar({ month: '2026-13' }, {}, (error) => {
      errors.push(error);
    });

    for (const nav of wrapper.findAll(`.${calendarClassNames.nav}`)) {
      await nav.trigger('click');
    }

    expect(errors).toEqual([]);
    expect(wrapper.emitted('update:month')).toBeUndefined();
  });

  it('keeps a controlled month until the consumer moves it', async () => {
    const wrapper = mountCalendar({ month: '2026-08' });

    await wrapper.findAll(`.${calendarClassNames.nav}`)[1]?.trigger('click');

    expect(wrapper.emitted('update:month')).toEqual([['2026-09']]);
    expect(titleText(wrapper)).toBe('Август 2026');

    await wrapper.setProps({ month: '2026-10' });

    expect(titleText(wrapper)).toBe('Октябрь 2026');
  });

  // Точка табуляции едет за фокусом и тогда, когда день выбрали мышью: Tab
  // обратно в сетку вернёт туда, где пользователь был, а не к выбранному дню.
  it('moves the tab stop to a day focused by click', async () => {
    const user = userEvent.setup();
    const wrapper = mountCalendar({ modelValue: '2026-08-12' });

    await user.click(day(wrapper, '2026-08-20').element);
    await flushPromises();

    expect(day(wrapper, '2026-08-20').attributes('tabindex')).toBe('0');
    expect(day(wrapper, '2026-08-12').attributes('tabindex')).toBe('-1');
  });

  it('keeps a single tab stop in the grid, on the selected day', () => {
    const wrapper = mountCalendar({ modelValue: '2026-08-12' });
    const stops = wrapper
      .findAll('[data-date]')
      .filter((button) => button.attributes('tabindex') === '0');

    expect(stops.map((button) => button.attributes('data-date'))).toEqual(['2026-08-12']);
  });

  it('puts the tab stop on today without a value and on the 1st in another month', async () => {
    const wrapper = mountCalendar();

    expect(day(wrapper, TODAY).attributes('tabindex')).toBe('0');

    await wrapper.findAll(`.${calendarClassNames.nav}`)[1]?.trigger('click');

    expect(day(wrapper, '2026-09-01').attributes('tabindex')).toBe('0');
  });

  it('enters the grid with one Tab and leaves it with the next', async () => {
    const user = userEvent.setup();
    mountCalendar({ modelValue: '2026-08-12' });
    const after = document.createElement('button');
    after.textContent = 'после';
    document.body.append(after);

    try {
      await user.tab();
      await user.tab();
      await user.tab();

      expect(focused()).toBe('2026-08-12');

      await user.tab();

      expect(document.activeElement).toBe(after);
    } finally {
      after.remove();
    }
  });

  it('moves focus by a day and a week with the arrows', async () => {
    const wrapper = mountCalendar({ modelValue: '2026-08-12' });
    (day(wrapper, '2026-08-12').element as HTMLElement).focus();

    await press(wrapper, '2026-08-12', 'ArrowRight');
    expect(focused()).toBe('2026-08-13');
    await press(wrapper, '2026-08-13', 'ArrowDown');
    expect(focused()).toBe('2026-08-20');
    await press(wrapper, '2026-08-20', 'ArrowLeft');
    expect(focused()).toBe('2026-08-19');
    await press(wrapper, '2026-08-19', 'ArrowUp');
    expect(focused()).toBe('2026-08-12');
    // Точка табуляции едет за фокусом: вернёшься Tab — окажешься здесь же.
    expect(day(wrapper, '2026-08-12').attributes('tabindex')).toBe('0');
  });

  it('jumps to the edges of the week with Home and End', async () => {
    const wrapper = mountCalendar({ modelValue: '2026-08-12' });

    await press(wrapper, '2026-08-12', 'Home');
    expect(focused()).toBe('2026-08-10');
    await press(wrapper, '2026-08-10', 'End');
    expect(focused()).toBe('2026-08-16');
  });

  it('pages a month with PageUp and PageDown and keeps focus on the day', async () => {
    const wrapper = mountCalendar({ modelValue: '2026-08-31' });

    await press(wrapper, '2026-08-31', 'PageDown');

    expect(titleText(wrapper)).toBe('Сентябрь 2026');
    expect(focused()).toBe('2026-09-30');
    expect(wrapper.emitted('update:month')).toEqual([['2026-09']]);

    await press(wrapper, '2026-09-30', 'PageUp');

    expect(titleText(wrapper)).toBe('Август 2026');
    expect(focused()).toBe('2026-08-30');
  });

  it('flips the month when an arrow crosses its edge', async () => {
    const wrapper = mountCalendar({ modelValue: '2026-08-31' });

    await press(wrapper, '2026-08-31', 'ArrowRight');

    expect(titleText(wrapper)).toBe('Сентябрь 2026');
    expect(focused()).toBe('2026-09-01');
  });

  it('picks the focused day with Enter and Space', async () => {
    const user = userEvent.setup();
    const wrapper = mountCalendar({ modelValue: '2026-08-12' });
    (day(wrapper, '2026-08-12').element as HTMLElement).focus();

    await user.keyboard('{ArrowRight}{Enter}');
    await user.keyboard('{ArrowRight}[Space]');

    expect(wrapper.emitted('update:modelValue')).toEqual([['2026-08-13'], ['2026-08-14']]);
  });

  // Навигацию сетка забирает себе, чтобы не прокрутить страницу под поповером.
  // Esc — не её: обработанный Esc шторка пропускает (1674fde), и поповер
  // остался бы открытым, а шторка — нет.
  it('claims navigation keys and leaves Escape to the popover', () => {
    const wrapper = mountCalendar({ modelValue: '2026-08-12' });
    const target = day(wrapper, '2026-08-12').element;
    const dispatch = (key: string) =>
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

    expect(dispatch('ArrowDown')).toBe(false);
    expect(dispatch('PageDown')).toBe(false);
    expect(dispatch('Escape')).toBe(true);
    expect(dispatch('Tab')).toBe(true);
  });

  // По APG Shift+PageUp/PageDown листает год, а решение владельца — только
  // месяц: сочетание остаётся браузеру, месяц за год не выдаётся.
  it('leaves Shift combinations to the browser', async () => {
    const wrapper = mountCalendar({ modelValue: '2026-08-12' });
    const target = day(wrapper, '2026-08-12').element;
    const dispatch = (key: string) =>
      target.dispatchEvent(
        new KeyboardEvent('keydown', { key, shiftKey: true, bubbles: true, cancelable: true }),
      );

    expect(dispatch('PageDown')).toBe(true);
    expect(dispatch('ArrowRight')).toBe(true);
    await flushPromises();
    expect(titleText(wrapper)).toBe('Август 2026');
    expect(wrapper.emitted('update:month')).toBeUndefined();
  });

  it('names days with dayLabel', () => {
    const wrapper = mountCalendar({ dayLabel: (date) => `срок ${date}` });

    expect(day(wrapper, TODAY).attributes('aria-label')).toBe('срок 2026-08-24');
    expect(day(wrapper, '2026-08-25').attributes('aria-label')).toBe('срок 2026-08-25');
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
    const wrapper = mountCalendar();
    const title = wrapper.get(`.${calendarClassNames.title}`);

    expect(title.attributes('id')).toBeTruthy();
    expect(wrapper.get('[role="grid"]').attributes('aria-labelledby')).toBe(title.attributes('id'));
    expect(title.attributes('aria-live')).toBe('polite');
  });

  it('merges the consumer class and attributes onto the root', () => {
    const wrapper = mountCalendar({}, { class: 'due-picker', 'aria-label': 'Срок' });

    expect(wrapper.classes()).toContain(calendarClassNames.root);
    expect(wrapper.classes()).toContain('due-picker');
    expect(wrapper.attributes('aria-label')).toBe('Срок');
  });
});
