<!-- biome-ignore-all lint/a11y/useSemanticElements: сетка дат — CSS grid без таблицы (прототип :1171); table/tr/td с переопределённым display браузеры лишают табличной семантики, поэтому роли grid/row/gridcell стоят явно -->
<!-- biome-ignore-all lint/a11y/useFocusableInteractive: по APG фокус в сетке дат несёт кнопка дня внутри gridcell (roving tabindex), а не сама ячейка, строка или заголовок колонки -->
<script setup lang="ts">
import { computed, nextTick, normalizeClass, ref, useAttrs, useId, watch } from 'vue';
import {
  buildCalendarMonthGrid,
  type CalendarDayCell,
  type CalendarGridCell,
  type CalendarRange,
  type CalendarRangeEdge,
  type CalendarRangeShortcut,
  type CalendarShortcut,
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
import type { CalendarProps } from './model/types';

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

// Fallthrough attrs раскладываем явно: класс потребителя идёт через ядро.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CalendarProps>(), {
  mode: 'single',
  modelValue: '',
  range: undefined,
  month: undefined,
  defaultMonth: undefined,
  shortcuts: () => [],
  rangeEdgeLabel: undefined,
});
const emit = defineEmits<{
  /** Выбор дня или быстрой кнопки. `''` — значение снято («Убрать срок»). Только `single`. */
  'update:modelValue': [value: string];
  /** Новый период после выбора дня или быстрой кнопки (`v-model:range`). Только `range`. */
  'update:range': [range: CalendarRange];
  /** Смена месяца: стрелки ‹ ›, PageUp/PageDown и стрелки через край месяца. */
  'update:month': [month: string];
}>();
const attrs = useAttrs();
const titleId = useId();
const gridRef = ref<HTMLElement | null>(null);

/** Период с проверенными границами; `null` — одиночный режим. */
const range = computed<CalendarRange | null>(() =>
  props.mode === 'range' ? normalizeCalendarRange(props.range ?? { from: '', to: '' }) : null,
);
/** Дата, от которой считать месяц и точку табуляции: в периоде — его начало. */
const anchor = computed(() =>
  range.value ? resolveCalendarRangeAnchor(range.value) : props.modelValue,
);

const uncontrolledMonth = ref(
  props.defaultMonth ?? resolveCalendarMonth(anchor.value, props.today),
);
const rangeKeyOf = (value: CalendarRange): string => `${value.from}|${value.to}`;
/**
 * Граница, которую поставит следующий выбор дня. На открытии и когда период
 * сменили снаружи (сброс фильтра) — по периоду: открытый «с 5 окт» ждёт конца.
 */
const edge = ref<CalendarRangeEdge>(range.value ? resolveCalendarRangeEdge(range.value) : 'from');
/** Период, который календарь отдал сам: его возврат пропом граница не сбрасывает. */
let emittedKey = range.value ? rangeKeyOf(range.value) : '';
watch(
  () => (range.value ? rangeKeyOf(range.value) : ''),
  (key) => {
    if (range.value && key !== emittedKey) {
      emittedKey = key;
      edge.value = resolveCalendarRangeEdge(range.value);
    }
  },
);
const edges: readonly CalendarRangeEdge[] = ['from', 'to'];
/** Умолчание подписи границы — английское, как у остальных подписей кита. */
const DEFAULT_EDGE_WORD: Record<CalendarRangeEdge, string> = { from: 'From', to: 'To' };
const edgeLabelOf = (which: CalendarRangeEdge): string => {
  const date = range.value?.[which] ?? '';
  return props.rangeEdgeLabel
    ? props.rangeEdgeLabel(which, date)
    : `${DEFAULT_EDGE_WORD[which]} ${date || '…'}`;
};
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
    value: range.value ? '' : anchor.value,
    range: range.value ?? undefined,
    today: props.today,
  }),
);
const tabStop = computed(() =>
  resolveCalendarTabStop({
    month: shownMonth.value,
    focusDate: focusDate.value,
    value: anchor.value,
    today: props.today,
  }),
);

const dayClassOf = (cell: CalendarDayCell): string => resolveCalendarDayView(cell).className;

/** Ключ недели — её первый день: у строки нет пустых недель. */
const rowKeyOf = (row: CalendarGridCell[]): string => row.find((cell) => cell !== null)?.date ?? '';

/** Выбор дня: в периоде он ставит нажатую границу. */
const pickDay = (date: string): void => {
  if (!range.value) {
    emit('update:modelValue', date);
    return;
  }
  const pick = pickCalendarRange(range.value, date, edge.value);
  emittedKey = rangeKeyOf(pick.range);
  edge.value = pick.edge;
  emit('update:range', pick.range);
};

/** Быстрая кнопка: в периоде — период целиком, граница — по нему, как на открытии. */
const pickShortcut = (shortcut: CalendarShortcut | CalendarRangeShortcut): void => {
  if (typeof shortcut.value === 'string') {
    emit('update:modelValue', shortcut.value);
    return;
  }
  const next = normalizeCalendarRange(shortcut.value);
  emittedKey = rangeKeyOf(next);
  edge.value = resolveCalendarRangeEdge(next);
  emit('update:range', next);
};

const shortcutKeyOf = (shortcut: CalendarShortcut | CalendarRangeShortcut): string =>
  typeof shortcut.value === 'string'
    ? `${shortcut.label}|${shortcut.value}`
    : `${shortcut.label}|${shortcut.value.from}|${shortcut.value.to}`;

const changeMonth = (next: string): void => {
  if (props.month === undefined) {
    uncontrolledMonth.value = next;
  }
  emit('update:month', next);
};

const pageMonth = (delta: number): void => {
  const next = resolveCalendarNavMonth(shownMonth.value, delta);
  if (next !== null) {
    changeMonth(next);
  }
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
    <div v-if="range || shortcuts.length > 0" :class="view.shortcutsClassName">
      <!-- Кнопки границ периода — первыми, как «С 5 окт», «По 11 окт» в TW-21.47. -->
      <template v-if="range">
        <button
          v-for="which in edges"
          :key="which"
          type="button"
          :class="resolveCalendarShortcutView({ active: edge === which }).className"
          :aria-pressed="edge === which ? 'true' : 'false'"
          @click="edge = which"
        >
          {{ edgeLabelOf(which) }}
        </button>
      </template>
      <button
        v-for="shortcut in shortcuts"
        :key="shortcutKeyOf(shortcut)"
        type="button"
        :class="resolveCalendarShortcutView({ tone: shortcut.tone }).className"
        @click="pickShortcut(shortcut)"
      >
        {{ shortcut.label }}
      </button>
    </div>

    <div :class="view.headerClassName">
      <button
        type="button"
        :class="view.navClassName"
        :aria-label="prevLabel"
        @click="pageMonth(-1)"
      >
        <span aria-hidden="true">‹</span>
      </button>
      <!-- Листание стрелкой меняет только подпись — её и объявляет скринридер. -->
      <span :id="titleId" :class="view.titleClassName" aria-live="polite">{{ title }}</span>
      <button
        type="button"
        :class="view.navClassName"
        :aria-label="nextLabel"
        @click="pageMonth(1)"
      >
        <span aria-hidden="true">›</span>
      </button>
    </div>

    <div
      ref="gridRef"
      role="grid"
      :aria-labelledby="titleId"
      :aria-multiselectable="range ? 'true' : undefined"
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
          <div v-if="cell === null" role="gridcell" />
          <!-- aria-selected — только у выбранного дня, как в примере APG: с «false» на
               остальных скринридер твердит «не выбрано» на каждом шаге стрелкой. В
               периоде выбраны границы и дни между ними. -->
          <div
            v-else
            role="gridcell"
            :aria-selected="cell.selected || cell.inRange ? 'true' : undefined"
          >
            <button
              type="button"
              :data-date="cell.date"
              :class="dayClassOf(cell)"
              :tabindex="cell.date === tabStop ? 0 : -1"
              :aria-label="dayLabel(cell.date)"
              :aria-current="cell.today ? 'date' : undefined"
              @click="pickDay(cell.date)"
            >
              {{ cell.day }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
