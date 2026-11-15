<script setup lang="ts">
import { ArrowIcon } from '@ambt-app/icons/vue';
import { computed, normalizeClass, useAttrs, useSlots } from 'vue';
import { resolveSelectButtonView } from '../../core';
import type { SelectButtonProps } from './model/types';

/*
 * Кнопка-поле «подпись: значение ▾» в облике `Select`, открывающая меню (K-52):
 * селект «Сортировка» раздела «Задачи» (ADR-075 р. 10). Меню она не открывает
 * сама — лишь триггер и якорь `Menu`: щелчок уходит нативным `click`, открытость
 * приходит обратно `expanded`.
 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SelectButtonProps>(), {
  prefix: undefined,
  size: 'default',
  active: false,
  expanded: false,
});
const slots = useSlots();
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveSelectButtonView({
    size: props.size,
    active: props.active,
    expanded: props.expanded,
    hasPrefix: Boolean(slots.prefix) || Boolean(props.prefix),
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, class: view.value.className };
});
</script>

<template>
  <button v-bind="rootAttrs" type="button" aria-haspopup="menu" :aria-expanded="view.ariaExpanded">
    <!-- Пробел после подписи — имени кнопки: зазор рисует flex. -->
    <template v-if="view.showPrefix">
      <span :class="view.prefixClassName"><slot name="prefix">{{ prefix }}</slot></span>{{ ' ' }}
    </template>
    <span :class="view.valueClassName"><slot /></span>
    <ArrowIcon :class="view.caretClassName" aria-hidden="true" focusable="false" />
  </button>
</template>
