<script setup lang="ts">
import { ArrowDownIcon, ArrowUpIcon } from '@ambt-app/icons/vue';
import { computed, normalizeClass, useAttrs } from 'vue';
import { nextTableSortDirection, resolveTableHeadView } from '../../core';
import type { TableHeadEmits, TableHeadProps } from './model/types';

/*
 * Заголовок столбца. С `sortable` — кнопка сортировки внутри `th` (K-51,
 * ADR-075 р. 10): `aria-sort` на ячейке, направление — в доступном имени
 * кнопки, стрелка ↑ / ↓. Порядок держит потребитель: `sort` несёт следующий
 * порядок по циклу «по умолчанию → обратный → снять».
 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TableHeadProps>(), {
  sortable: false,
  sortDirection: null,
  defaultSortDirection: 'asc',
  ascendingLabel: undefined,
  descendingLabel: undefined,
});
const emit = defineEmits<TableHeadEmits>();
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveTableHeadView({
    sortable: props.sortable,
    sortDirection: props.sortDirection,
    defaultSortDirection: props.defaultSortDirection,
    ascendingLabel: props.ascendingLabel,
    descendingLabel: props.descendingLabel,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
    // Несортируемому `aria-sort` не ставим и чужой не затираем.
    ...(view.value.sortable ? { 'aria-sort': view.value.ariaSort } : {}),
  };
});

const icon = computed(() => (view.value.iconDirection === 'asc' ? ArrowUpIcon : ArrowDownIcon));

const onClick = () => {
  emit('sort', nextTableSortDirection(props.sortDirection, props.defaultSortDirection));
};
</script>

<template>
  <th v-bind="rootAttrs">
    <button v-if="view.sortable" type="button" :class="view.buttonClassName" @click="onClick">
      <span :class="view.labelClassName"><slot /></span>
      <span v-if="view.hint" :class="view.hintClassName">, {{ view.hint }}</span>
      <component :is="icon" :class="view.iconClassName" aria-hidden="true" focusable="false" />
    </button>
    <slot v-else />
  </th>
</template>
