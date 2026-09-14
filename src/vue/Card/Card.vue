<script setup lang="ts">
import { computed, normalizeClass, useAttrs, useSlots } from 'vue';
import { cardClassNames, resolveCardView } from '../../core';
import type { CardProps } from './model/types';

// Fallthrough attrs иначе не попали бы на root при слотах — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CardProps>(), {
  titleAs: 'p',
  // Дефолт обязателен: без него Vue кастит отсутствующий Boolean-проп сам, и
  // ядро получало бы не то, что написал потребитель.
  interactive: false,
  compact: false,
  actionsOnHover: false,
  actionsActive: false,
});
const slots = useSlots();
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveCardView({
    hasTitle: Boolean(slots.title || props.title),
    hasActions: Boolean(slots.actions),
    hasContent: Boolean(slots.default),
    interactive: props.interactive,
    compact: props.compact,
    actionsOnHover: props.actionsOnHover,
    actionsActive: props.actionsActive,
    titleAs: props.titleAs,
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
    <div v-if="view.showHeader" :class="cardClassNames.header">
      <component :is="view.titleTag" v-if="view.showTitle" :class="cardClassNames.title">
        <slot name="title">{{ title }}</slot>
      </component>
      <div v-if="view.showActions" :class="cardClassNames.actions">
        <slot name="actions" />
      </div>
    </div>
    <div v-if="view.showContent" :class="cardClassNames.content">
      <slot />
    </div>
  </div>
</template>
