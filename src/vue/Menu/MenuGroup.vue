<script setup lang="ts">
import { computed, inject, normalizeClass, useAttrs, useId } from 'vue';
import { resolveMenuGroupView } from '../../core';
import { MENU_PRESENTATION_KEY } from './lib/presentation';
import type { MenuGroupProps } from './model/types';

/*
 * Группа пунктов выбора с подписью (K-53): «Поле» и «Порядок» меню сортировки
 * «Задач». Подпись — не пункт: стрелки её не видят, группа называется ею через
 * `aria-labelledby`. Пункты внутри — `MenuItem` с `checked`: отмечен один.
 * Вид подписи — по виду меню: панель или лист.
 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<MenuGroupProps>(), { label: undefined });
const attrs = useAttrs();
const labelId = useId();
const presentation = inject(
  MENU_PRESENTATION_KEY,
  computed(() => 'panel' as const),
);

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveMenuGroupView({
    presentation: presentation.value,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, class: view.value.className };
});
</script>

<template>
  <!-- biome-ignore lint/a11y/useSemanticElements: группа пунктов внутри `role="menu"` — `fieldset` там не место (WAI-ARIA APG, menu с group) -->
  <div v-bind="rootAttrs" role="group" :aria-labelledby="labelId">
    <span :id="labelId" :class="view.labelClassName">
      <slot name="label">{{ props.label }}</slot>
    </span>
    <slot />
  </div>
</template>
