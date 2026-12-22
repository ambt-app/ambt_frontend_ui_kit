<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveCountBadgeView } from '../../core';
import type { CountBadgeProps } from './model/types';

// Значок декоративный: имя называет владелец значка. Fallthrough attrs иначе перетёрли бы class.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CountBadgeProps>(), { ringed: false });
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveCountBadgeView({
    count: props.count,
    ringed: props.ringed,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  // Раньше `rest`: потребитель вправе вернуть значку имя.
  return { 'aria-hidden': true, ...rest, class: view.value.className };
});
</script>

<template>
  <span v-if="!view.hidden" v-bind="rootAttrs">{{ view.label }}</span>
</template>
