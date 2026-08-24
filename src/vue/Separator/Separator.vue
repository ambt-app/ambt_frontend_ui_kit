<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveSeparatorView } from '../../core/Separator';

// Fallthrough attrs иначе перетёрли бы вычисленный class — раскладываем явно.
defineOptions({ inheritAttrs: false });

const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveSeparatorView({ className: consumerClass || undefined });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return {
    ...rest,
    class: view.value.className,
    role: view.value.role,
    'aria-orientation': view.value.ariaOrientation,
  };
});
</script>

<template>
  <div v-bind="rootAttrs">
    <span :class="view.lineClassName" />
  </div>
</template>
