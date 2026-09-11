import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { computed, ref } from 'vue';
import { addCalendarDays, type CalendarShortcut } from '../../core';
import Calendar from './Calendar.vue';
import type { CalendarProps } from './model/types';

/** «Сегодня» демо прототипа — 24.08.2026 (:2067). */
const TODAY = '2026-08-24';

/** Названия месяцев в именительном падеже (прототип :2622). */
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

/** Неделя с понедельника (прототип :2700). */
const WEEKDAY_NAMES = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

/**
 * Набор быстрых кнопок трекера (прототип :2668–2670): «Убрать срок» — только
 * когда срок задан.
 */
const dueShortcuts = (value: string): CalendarShortcut[] => [
  { label: 'Сегодня', value: TODAY },
  { label: 'Завтра', value: addCalendarDays(TODAY, 1) },
  { label: 'Через неделю', value: addCalendarDays(TODAY, 7) },
  ...(value ? [{ label: 'Убрать срок', value: '', tone: 'danger' as const }] : []),
];

/**
 * Поверхность поповера до появления его в ките: ширина 300 (прототип :2627),
 * поля, рамка, радиус и тень — как у панели выбора значения (:1146).
 */
const popoverSurface = [
  'width: 300px',
  'box-sizing: border-box',
  'padding: 8px',
  'background: var(--sfDD)',
  'border: var(--bw) solid var(--line)',
  'border-radius: var(--rc)',
  'box-shadow: var(--sh)',
  'backdrop-filter: var(--bf)',
].join('; ');

const meta = {
  title: 'UI/Calendar',
  component: Calendar,
  parameters: { layout: 'centered' },
  args: {
    modelValue: '2026-08-28',
    today: TODAY,
    monthNames: MONTH_NAMES,
    weekdayNames: WEEKDAY_NAMES,
    prevLabel: 'Предыдущий месяц',
    nextLabel: 'Следующий месяц',
  },
  // Календарь с состоянием: стори показывает выбор, а не застывший кадр.
  render: (args) => ({
    components: { Calendar },
    setup: () => {
      const value = ref(args.modelValue);
      const shortcuts = computed(() => args.shortcuts ?? dueShortcuts(value.value));
      return { args, value, shortcuts, popoverSurface };
    },
    template: `
      <div :style="popoverSurface">
        <Calendar v-bind="args" v-model="value" :shortcuts="shortcuts" />
      </div>
    `,
  }),
} satisfies Meta<CalendarProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Срок задан: выбранный день залит акцентом, сегодня — в рамке. */
export const Default: Story = {};

/** Срока нет: месяц сегодняшнего дня, «Убрать срок» не показывается. */
export const Empty: Story = { args: { modelValue: '' } };

/** Просроченный срок: прошедшие дни приглушены, но выбираются. */
export const Overdue: Story = { args: { modelValue: '2026-08-12' } };

/** Без быстрых кнопок — только шапка месяца и сетка. */
export const WithoutShortcuts: Story = { args: { shortcuts: [] } };
