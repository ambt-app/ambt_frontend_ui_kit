<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveTextView } from '../../core';
import type { TextProps } from './model/types';

// Fallthrough attrs иначе не попали бы на root при слоте — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TextProps>(), {
  variant: 'body-regular',
  as: 'span',
});
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveTextView({
    variant: props.variant,
    as: props.as,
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
  <component :is="view.tag" v-bind="rootAttrs">
    <slot />
  </component>
</template>
