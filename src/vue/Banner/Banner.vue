<script setup lang="ts">
import { computed, normalizeClass, useAttrs, useSlots } from 'vue';
import { resolveBannerView } from '../../core';
import type { BannerProps } from './model/types';

// Fallthrough attrs иначе перетёрли бы вычисленный class — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<BannerProps>(), {
  tone: 'info',
  attention: false,
  title: undefined,
  description: undefined,
});
const attrs = useAttrs();
const slots = useSlots();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveBannerView({
    tone: props.tone,
    attention: props.attention,
    hasIcon: Boolean(slots.icon),
    hasTitle: Boolean(props.title || slots.title),
    hasDescription: Boolean(props.description || slots.description),
    hasAction: Boolean(slots.action),
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, class: view.value.rootClassName, role: view.value.role };
});
</script>

<template>
  <div v-bind="rootAttrs">
    <span v-if="view.showIcon" :class="view.iconClassName">
      <slot name="icon" />
    </span>

    <div :class="view.copyClassName">
      <p v-if="view.showTitle" :class="view.titleClassName">
        <slot name="title">{{ title }}</slot>
      </p>
      <p v-if="view.showDescription" :class="view.descriptionClassName">
        <slot name="description">{{ description }}</slot>
      </p>
    </div>

    <div v-if="view.showAction" :class="view.actionClassName">
      <slot name="action" />
    </div>
  </div>
</template>
