<script setup lang="ts">
import { onBeforeUnmount, onMounted, useId, useTemplateRef, watch } from 'vue';
import { controlTooltip, tooltipClassNames } from '../../core';
import type { TooltipProps } from './model/types';

// Подсказка у значка (NF-18.40…18.42, ADR-079): наведение и фокус с клавиатуры
// показывают, Escape прячет, на тач её нет. Поведение — `controlTooltip` ядра.
const props = withDefaults(defineProps<TooltipProps>(), { content: '', focusTarget: null });
defineSlots<{ default(): unknown; content?(): unknown }>();

const id = useId();
const root = useTemplateRef<HTMLSpanElement>('root');
const panel = useTemplateRef<HTMLSpanElement>('panel');
let stop: (() => void) | undefined;

const start = (): void => {
  stop?.();
  stop =
    root.value && panel.value
      ? controlTooltip({ root: root.value, panel: panel.value, focusTarget: props.focusTarget })
      : undefined;
};

onMounted(start);
watch(() => props.focusTarget, start, { flush: 'post' });
onBeforeUnmount(() => stop?.());
</script>

<template>
  <span ref="root" :class="tooltipClassNames.root">
    <slot />
    <span :id="id" ref="panel" role="tooltip" hidden :class="tooltipClassNames.panel">
      <slot name="content">{{ content }}</slot>
    </span>
  </span>
</template>
