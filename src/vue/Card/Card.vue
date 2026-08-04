<script setup lang="ts">
import { computed, normalizeClass, useAttrs, useSlots } from 'vue';
import { cardClassNames, resolveCardView } from '../../core';
import type { CardProps } from './model/types';

// Fallthrough attrs иначе не попали бы на root при слотах — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = defineProps<CardProps>();
const slots = useSlots();
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveCardView({
    hasTitle: Boolean(slots.title || props.title),
    hasContent: Boolean(slots.default),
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
  <div v-bind="rootAttrs">
    <p v-if="view.showTitle" :class="cardClassNames.title">
      <slot name="title">{{ title }}</slot>
    </p>
    <div v-if="view.showContent" :class="cardClassNames.content">
      <slot />
    </div>
  </div>
</template>
