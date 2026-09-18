<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveButtonGroupView } from '../../core';

/**
 * Несколько кнопок одной плашкой. Роли у контейнера нет намеренно: кнопки
 * внутри остаются самостоятельными, и группа для вспомогательных технологий —
 * только вёрстка.
 */
const props = defineProps<{ active?: boolean }>();

// Fallthrough attrs иначе перетёрли бы вычисленный class — раскладываем явно.
defineOptions({ inheritAttrs: false });

const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveButtonGroupView({ active: props.active, className: consumerClass || undefined });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, class: view.value.className, 'data-active': view.value.dataActive };
});
</script>

<template>
  <div v-bind="rootAttrs">
    <slot />
  </div>
</template>
