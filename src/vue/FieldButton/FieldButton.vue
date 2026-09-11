<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveFieldButtonView } from '../../core';
import type { FieldButtonProps } from './model/types';

/**
 * Плашка «подпись / значение ▾» — свойство задачи в шторке (прототип :1108–1125).
 *
 * Поповер плашка не открывает сама: она лишь триггер и якорь. Щелчок уходит
 * нативным `click`, открытость приходит обратно `expanded`. Esc компонент не
 * обрабатывает — его закрывает поповер.
 */

// Корень у плашки выбирается условием (кнопка или статичный div), поэтому
// fallthrough attrs раскладываем явно — так же, как у Button.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<FieldButtonProps>(), {
  tone: 'normal',
  haspopup: 'dialog',
});
const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveFieldButtonView({
    tone: props.tone,
    mono: props.mono,
    expanded: props.expanded,
    haspopup: props.haspopup,
    readOnly: props.readOnly,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  const className = view.value.className;
  if (view.value.isButton) {
    return { ...rest, class: className };
  }
  // `onClick` статичной плашке не достаётся: она не орган управления.
  const { onClick: _onClick, ...inert } = rest;
  return { ...inert, class: className };
});
</script>

<template>
  <button
    v-if="view.isButton"
    v-bind="rootAttrs"
    type="button"
    :disabled="disabled"
    :aria-haspopup="view.ariaHaspopup"
    :aria-expanded="view.ariaExpanded"
  >
    <span :class="view.labelClassName">{{ label }}</span>{{ ' ' }}
    <span :class="view.rowClassName">
      <span :class="view.valueClassName">
        <slot name="value">{{ value }}</slot>
      </span>
      <!-- Каретка — украшение: без aria-hidden она попадала бы в имя кнопки. -->
      <span v-if="view.showCaret" :class="view.caretClassName" aria-hidden="true">▾</span>
    </span>
  </button>
  <div v-else v-bind="rootAttrs">
    <span :class="view.labelClassName">{{ label }}</span>{{ ' ' }}
    <span :class="view.rowClassName">
      <span :class="view.valueClassName">
        <slot name="value">{{ value }}</slot>
      </span>
    </span>
  </div>
</template>
