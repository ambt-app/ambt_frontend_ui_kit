<script setup lang="ts">
import { DocumentIcon } from '@ambt-app/icons/vue';
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveTableEmptyView } from '../../core';
import type { TableEmptyProps } from './model/types';

// Fallthrough attrs иначе не попали бы на root при слотах — раскладываем явно.
defineOptions({ inheritAttrs: false });

const props = defineProps<TableEmptyProps>();
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveTableEmptyView({
    // Дефолт — DocumentIcon в слоте; потребитель перекрывает через `#icon`.
    hasIcon: true,
    title: props.title,
    description: props.description,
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
    <div v-if="view.showIcon" :class="view.iconClassName">
      <slot name="icon">
        <DocumentIcon :width="48" :height="48" aria-hidden="true" />
      </slot>
    </div>
    <p :class="view.titleClassName">
      <slot name="title">{{ view.title }}</slot>
    </p>
    <p :class="view.descriptionClassName">
      <slot name="description">{{ view.description }}</slot>
    </p>
  </div>
</template>
