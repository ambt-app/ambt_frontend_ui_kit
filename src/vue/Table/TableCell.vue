<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { tableClassNames } from '../../core';

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();

const rootClassName = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return [tableClassNames.cell, consumerClass].filter(Boolean).join(' ');
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: rootClassName.value,
  };
});
</script>

<template>
  <td v-bind="rootAttrs">
    <slot />
  </td>
</template>
