<!-- biome-ignore-all lint/a11y/useSemanticElements: сетка дат — CSS grid без таблицы (прототип :1171); table/tr/td с переопределённым display браузеры лишают табличной семантики, поэтому роли grid/row/gridcell стоят явно -->
<!-- biome-ignore-all lint/a11y/useFocusableInteractive: по APG фокус в сетке дат несёт кнопка дня внутри gridcell (roving tabindex), а не сама ячейка, строка или заголовок колонки -->
<script setup lang="ts">
import { computed, nextTick, normalizeClass, ref, useAttrs, useId } from 'vue';
import {
  addCalendarMonths,
  buildCalendarMonthGrid,
  type CalendarDayCell,
  type CalendarGridCell,
  calendarMonthOf,
  focusCalendarDay,
  formatCalendarDayLabel,
  formatCalendarTitle,
  readCalendarEventDate,
  resolveCalendarDayView,
  resolveCalendarKeyTarget,
  resolveCalendarMonth,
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

// Fallthrough attrs раскладываем явно: класс потребителя идёт через ядро.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CalendarProps>(), {
  month: undefined,
  defaultMonth: undefined,
  shortcuts: () => [],
  dayLabel: undefined,
});
const emit = defineEmits<{
  /** Выбор дня или быстрой кнопки. `''` — значение снято («Убрать срок»). */
  'update:modelValue': [value: string];
  /** Смена месяца: стрелки ‹ ›, PageUp/PageDown и стрелки через край месяца. */
  'update:month': [month: string];
}>();
const attrs = useAttrs();
const titleId = useId();
const gridRef = ref<HTMLElement | null>(null);

const uncontrolledMonth = ref(
  props.defaultMonth ?? resolveCalendarMonth(props.modelValue, props.today),
);
const shownMonth = computed(() => props.month ?? uncontrolledMonth.value);
/** День, где фокус стоял последним: на нём точка табуляции сетки. */
const focusDate = ref<string | null>(null);

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveCalendarView({ className: consumerClass || undefined });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, class: view.value.className };
});

const title = computed(() => formatCalendarTitle(shownMonth.value, props.monthNames));
const rows = computed(() =>
  buildCalendarMonthGrid({
    month: shownMonth.value,
    value: props.modelValue,
    today: props.today,
  }),
);
const tabStop = computed(() =>
  resolveCalendarTabStop({
    month: shownMonth.value,
    focusDate: focusDate.value,
    value: props.modelValue,
    today: props.today,
  }),
);

const labelOf = (date: string): string =>
  props.dayLabel ? props.dayLabel(date) : formatCalendarDayLabel(date, props.monthNames);

const dayClassOf = (cell: CalendarDayCell): string => resolveCalendarDayView(cell).className;

/** Ключ недели — её первый день: у строки нет пустых недель. */
const rowKeyOf = (row: CalendarGridCell[]): string => row.find((cell) => cell !== null)?.date ?? '';

const select = (value: string): void => {
  emit('update:modelValue', value);
};

const changeMonth = (next: string): void => {
  if (props.month === undefined) {
    uncontrolledMonth.value = next;
  }
  emit('update:month', next);
};

const onGridKeydown = (event: KeyboardEvent): void => {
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
  if (nextMonth !== shownMonth.value) {
    changeMonth(nextMonth);
  }
  focusDate.value = next;
  // День соседнего месяца появляется в сетке только после перерисовки.
  void nextTick(() => {
    focusCalendarDay(gridRef.value, next);
  });
};

// Фокус пришёл на день мышью или Tab — точка табуляции едет за ним.
const onGridFocusin = (event: FocusEvent): void => {
  const date = readCalendarEventDate(event.target);
  if (date !== null) {
    focusDate.value = date;
  }
};
</script>

<template>
  <div v-bind="rootAttrs">
    <div v-if="shortcuts.length > 0" :class="view.shortcutsClassName">
      <button
        v-for="shortcut in shortcuts"
        :key="`${shortcut.label}|${shortcut.value}`"
        type="button"
        :class="resolveCalendarShortcutView({ tone: shortcut.tone }).className"
        @click="select(shortcut.value)"
      >
        {{ shortcut.label }}
      </button>
    </div>

    <div :class="view.headerClassName">
      <button
        type="button"
        :class="view.navClassName"
        :aria-label="prevLabel"
        @click="changeMonth(addCalendarMonths(shownMonth, -1))"
      >
        <span aria-hidden="true">‹</span>
      </button>
      <!-- Листание стрелкой меняет только подпись — её и объявляет скринридер. -->
      <span :id="titleId" :class="view.titleClassName" aria-live="polite">{{ title }}</span>
      <button
        type="button"
        :class="view.navClassName"
        :aria-label="nextLabel"
        @click="changeMonth(addCalendarMonths(shownMonth, 1))"
      >
        <span aria-hidden="true">›</span>
      </button>
    </div>

    <div
      ref="gridRef"
      role="grid"
      :aria-labelledby="titleId"
      :class="view.gridClassName"
      @keydown="onGridKeydown"
      @focusin="onGridFocusin"
    >
      <!-- Строки только для доступности: в раскладке их нет (display: contents, прототип :1171). -->
      <div role="row" :class="view.rowClassName">
        <span
          v-for="(name, index) in weekdayNames"
          :key="index"
          role="columnheader"
          :class="view.weekdayClassName"
        >
          {{ name }}
        </span>
      </div>
      <div v-for="row in rows" :key="rowKeyOf(row)" role="row" :class="view.rowClassName">
        <template v-for="(cell, index) in row" :key="cell ? cell.date : `empty-${index}`">
          <!-- Пустая ячейка до 1-го или после последнего: у grid в каждой строке семь ячеек. -->
          <div v-if="cell === null" role="gridcell" :class="view.cellClassName" />
          <div
            v-else
            role="gridcell"
            :aria-selected="cell.selected ? 'true' : 'false'"
            :class="view.cellClassName"
          >
            <button
              type="button"
              :data-date="cell.date"
              :class="dayClassOf(cell)"
              :tabindex="cell.date === tabStop ? 0 : -1"
              :aria-label="labelOf(cell.date)"
              :aria-current="cell.today ? 'date' : undefined"
              @click="select(cell.date)"
            >
              {{ cell.day }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
