<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { tableClassNames } from '../../core';

defineOptions({ inheritAttrs: false });

const attrs = useAttrs();

const rootClassName = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return [tableClassNames.header, consumerClass].filter(Boolean).join(' ');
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
  <thead v-bind="rootAttrs">
    <slot />
  </thead>
</template>
