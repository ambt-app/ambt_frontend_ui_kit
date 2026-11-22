<script setup lang="ts">
import {
  PriorityHighestIcon,
  PriorityHighIcon,
  PriorityLowestIcon,
  PriorityLowIcon,
  PriorityMediumIcon,
} from '@ambt-app/icons/vue';
import { type Component, computed, normalizeClass, useAttrs } from 'vue';
import { defaultPriorityIconLabel, type PriorityLevel, resolvePriorityIconView } from '../../core';
import type { PriorityIconProps } from './model/types';

// Класс потребителя сливаем в классы ядра, остальные attrs кладём на svg явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PriorityIconProps>(), {
  level: null,
  size: 16,
  label: undefined,
  decorative: false,
});
const attrs = useAttrs();

const icons: Record<PriorityLevel, Component> = {
  highest: PriorityHighestIcon,
  high: PriorityHighIcon,
  medium: PriorityMediumIcon,
  low: PriorityLowIcon,
  lowest: PriorityLowestIcon,
};

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolvePriorityIconView({
    level: props.level,
    size: props.size,
    className: consumerClass || undefined,
  });
});

const iconAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  const level = view.value.level;
  const a11y =
    props.decorative || !level
      ? { 'aria-hidden': 'true' }
      : {
          role: 'img',
          'aria-hidden': undefined,
          'aria-label': props.label ?? defaultPriorityIconLabel(level),
        };
  return { ...rest, class: view.value.className, focusable: 'false', ...a11y };
});
</script>

<template>
  <component :is="icons[view.level]" v-if="view.level" v-bind="iconAttrs" />
</template>
