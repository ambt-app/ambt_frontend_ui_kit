<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveTableRowView } from '../../core';
import type { TableRowProps } from './model/types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TableRowProps>(), {
  interactive: false,
});
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveTableRowView({
    interactive: props.interactive,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
  };
});
</script>

<template>
  <tr v-bind="rootAttrs">
    <slot />
  </tr>
</template>
