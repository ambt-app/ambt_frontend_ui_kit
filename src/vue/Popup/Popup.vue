<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolvePopupView } from '../../core';

// Восемь слотов-пунктов и два разделителя в макете — обход ограничения
// редактора макетов, а не требование к коду: здесь это обычный слот по умолчанию.

// Fallthrough attrs иначе перетёрли бы вычисленный class — раскладываем явно.
defineOptions({ inheritAttrs: false });

const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolvePopupView({ className: consumerClass || undefined });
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
