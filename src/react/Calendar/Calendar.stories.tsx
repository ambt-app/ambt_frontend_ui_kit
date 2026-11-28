import { useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { addCalendarDays, parseCalendarDate } from '../../core';
import { Calendar } from './Calendar';
import type {
  CalendarProps,
  CalendarRange,
  CalendarRangeEdge,
  CalendarRangeShortcut,
  CalendarShortcut,
} from './model/types';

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

/** Месяцы в родительном падеже — для доступного имени дня. */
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

/** Имя дня для скринридера — «24 августа 2026»: падеж и порядок решает потребитель. */
const dayLabel = (date: string): string => {
  const parts = parseCalendarDate(date);
  return parts ? `${parts.day} ${MONTH_NAMES_GENITIVE[parts.month - 1]} ${parts.year}` : date;
};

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
const popoverSurface = {
  width: 300,
  boxSizing: 'border-box' as const,
  padding: 8,
  background: 'var(--sfDD)',
  border: 'var(--bw) solid var(--line)',
  borderRadius: 'var(--rc)',
  boxShadow: 'var(--sh)',
  backdropFilter: 'var(--bf)',
};

/** Календарь с состоянием: стори показывает выбор, а не застывший кадр. */
const DuePicker = ({
  value: initial,
  shortcuts,
  ...args
}: Extract<CalendarProps, { mode?: 'single' }>) => {
  const [value, setValue] = useState(initial);
  return (
    <Calendar
      {...args}
      value={value}
      shortcuts={shortcuts ?? dueShortcuts(value)}
      onChange={setValue}
    />
  );
};

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof Calendar> = {
  title: 'UI/Calendar',
  component: Calendar,
  parameters: { layout: 'centered' },
  args: {
    value: '2026-08-28',
    today: TODAY,
    monthNames: MONTH_NAMES,
    weekdayNames: WEEKDAY_NAMES,
    prevLabel: 'Предыдущий месяц',
    nextLabel: 'Следующий месяц',
    dayLabel,
    onChange: () => {},
  },
  render: (args) => <DuePicker {...(args as Extract<CalendarProps, { mode?: 'single' }>)} />,
  decorators: [
    (Story) => (
      <div style={popoverSurface}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Calendar>;

/** Срок задан: выбранный день залит акцентом, сегодня — в рамке. */
export const Default: Story = {};

/** Срока нет: месяц сегодняшнего дня, «Убрать срок» не показывается. */
export const Empty: Story = { args: { value: '' } };

/** Просроченный срок: прошедшие дни приглушены, но выбираются. */
export const Overdue: Story = { args: { value: '2026-08-12' } };

/** Без быстрых кнопок — только шапка месяца и сетка. */
export const WithoutShortcuts: Story = { args: { shortcuts: [] } };

/** Короткие месяцы для подписи границы: «5 окт». */
const MONTH_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

/** Подпись кнопки границы, как её соберёт трекер: «С 5 окт», «По …» у открытой. */
const rangeEdgeLabel = (edge: CalendarRangeEdge, date: string): string => {
  const parts = parseCalendarDate(date);
  const word = edge === 'from' ? 'С' : 'По';
  return parts ? `${word} ${parts.day} ${MONTH_SHORT[parts.month - 1]}` : `${word} …`;
};

/** «Сбросить» — период целиком пустой, тон `--sub` (TW-21.47). */
const rangeShortcuts: CalendarRangeShortcut[] = [
  { label: 'Сбросить', value: { from: '', to: '' }, tone: 'muted' },
];

/** Период с состоянием: «сегодня» кадра TW-21.47 — 3 октября. */
const RangePicker = ({ initial }: { initial: CalendarRange }) => {
  const [value, setValue] = useState(initial);
  return (
    <Calendar
      mode="range"
      value={value}
      onChange={setValue}
      today="2026-10-03"
      monthNames={MONTH_NAMES}
      weekdayNames={WEEKDAY_NAMES}
      prevLabel="Предыдущий месяц"
      nextLabel="Следующий месяц"
      dayLabel={dayLabel}
      rangeEdgeLabel={rangeEdgeLabel}
      shortcuts={rangeShortcuts}
    />
  );
};

/**
 * Период «С» — «По» (TW-21.47; фильтр «Срок», значение «Период»): границы 5 и 11
 * октября закрашены, дни между ними — подложкой `--s2`. Кнопка нажатой границы
 * — в рамке `--accT`: следующий выбор дня ставит её.
 */
export const Range: Story = {
  render: () => <RangePicker initial={{ from: '2026-10-05', to: '2026-10-11' }} />,
};

/** Открытый период «с 5 окт» (ADR-076): конца нет, нажата «По» — следующий день его поставит. */
export const RangeOpen: Story = {
  render: () => <RangePicker initial={{ from: '2026-10-05', to: '' }} />,
};

/** Пустой период: нажата «С», первый выбор дня ставит начало. */
export const RangeEmpty: Story = {
  render: () => <RangePicker initial={{ from: '', to: '' }} />,
};
