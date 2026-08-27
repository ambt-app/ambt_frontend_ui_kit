<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
// Импорт из ядра компонента напрямую: экспорт в барель ядра подключает координатор.
import { resolveSwitchView } from '../../core/Switch';
import type { SwitchProps } from './model/types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SwitchProps>(), {
  disabled: false,
});

// v-model без имени: включённость — единственное значение компонента.
const checked = defineModel<boolean>({ default: false });

const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveSwitchView({
    checked: checked.value,
    disabled: props.disabled,
    className: consumerClass || undefined,
  });
});

// class остаётся на корневом label, остальные атрибуты уходят на нативный input.
const inputAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const onChange = (event: Event) => {
  checked.value = (event.target as HTMLInputElement).checked;
};
</script>

<template>
  <!-- Нативный checkbox с ролью switch внутри label: семантика тумблера для
       скринридера, checked/фокус — от браузера; трек и ползунок рисуют спаны. -->
  <!-- biome-ignore lint/a11y/noLabelWithoutControl: label оборачивает нативный input, подпись приходит слотом -->
  <label :class="view.rootClassName">
    <input
      v-bind="inputAttrs"
      :id="id"
      type="checkbox"
      role="switch"
      :aria-checked="view.isChecked"
      :class="view.inputClassName"
      :name="name"
      :value="value"
      :checked="view.isChecked"
      :disabled="view.isDisabled"
      @change="onChange"
    />
    <span :class="view.trackClassName" aria-hidden="true">
      <span :class="view.thumbClassName"></span>
    </span>
    <span v-if="$slots.default" :class="view.labelClassName"><slot /></span>
  </label>
</template>
