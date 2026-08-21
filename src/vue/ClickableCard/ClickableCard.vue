<script setup lang="ts">
import { computed, normalizeClass, useAttrs, useSlots } from 'vue';
import { clickableCardClassNames, resolveClickableCardView } from '../../core';
import type { ClickableCardProps } from './model/types';

// Fallthrough attrs иначе не попали бы на root при слотах — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ClickableCardProps>(), {
  type: 'button',
});
const slots = useSlots();
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveClickableCardView({
    hasIcon: Boolean(slots.icon),
    hasLabel: Boolean(slots.default),
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, class: view.value.className };
});
</script>

<template>
  <button v-bind="rootAttrs" :type="props.type">
    <span :class="clickableCardClassNames.content">
      <span v-if="view.showIcon" :class="clickableCardClassNames.icon">
        <slot name="icon" />
      </span>
      <span v-if="view.showLabel" :class="clickableCardClassNames.label">
        <slot />
      </span>
    </span>
  </button>
</template>
