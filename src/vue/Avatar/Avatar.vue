<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveAvatarView } from '../../core';
import type { AvatarProps } from './model/types';

// Fallthrough attrs иначе не попали бы на root при слоте — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<AvatarProps>(), {
  size: 24,
  tone: 'primary',
  initialsSize: 'default',
});
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveAvatarView({
    size: props.size,
    tone: props.tone,
    initialsSize: props.initialsSize,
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
