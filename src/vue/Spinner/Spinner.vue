<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveSpinnerView } from '../../core';
import type { SpinnerProps } from './model/types';

// Fallthrough attrs иначе перетёрли бы вычисленный class — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SpinnerProps>(), {
  size: 14,
  tone: 'default',
  label: undefined,
});
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveSpinnerView({
    size: props.size,
    tone: props.tone,
    label: props.label,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
    role: view.value.role,
  };
});
</script>

<template>
  <span v-bind="rootAttrs">
    <span :class="view.labelClassName">{{ view.label }}</span>
  </span>
</template>
