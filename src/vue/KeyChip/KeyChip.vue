<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveKeyChipView } from '../../core';
import type { KeyChipProps } from './model/types';

// Fallthrough attrs иначе не попали бы на root при слоте — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<KeyChipProps>(), {
  variant: 'bordered',
  size: 11.5,
});
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveKeyChipView({
    variant: props.variant,
    size: props.size,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, class: view.value.className };
});
</script>

<template>
  <span v-bind="rootAttrs">
    <slot />
  </span>
</template>
