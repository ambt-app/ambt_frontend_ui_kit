<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveTooltipView } from '../../core/Tooltip';

// Fallthrough attrs иначе перетёрли бы вычисленный class — раскладываем явно.
defineOptions({ inheritAttrs: false });

// Пропов нет намеренно: в макете нарисован только пузырь, а позиционирование,
// показ по наведению и таймауты держит потребитель. Содержимое — слот по умолчанию.
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveTooltipView({ className: consumerClass || undefined });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, class: view.value.className, role: view.value.role };
});
</script>

<template>
  <div v-bind="rootAttrs">
    <slot />
  </div>
</template>
