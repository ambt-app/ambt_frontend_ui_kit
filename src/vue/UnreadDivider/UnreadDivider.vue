<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveUnreadDividerView } from '../../core';
import type { UnreadDividerProps } from './model/types';

// Fallthrough attrs иначе перетёрли бы вычисленный class — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = defineProps<UnreadDividerProps>();
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveUnreadDividerView({ className: consumerClass || undefined });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { 'aria-label': props.label, ...rest, class: view.value.className, role: view.value.role };
});
</script>

<template>
  <div v-bind="rootAttrs">
    <span aria-hidden="true" :class="view.lineClassName" />
    <span :class="view.labelClassName"><slot>{{ label }}</slot></span>
  </div>
</template>
