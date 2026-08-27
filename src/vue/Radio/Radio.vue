<script setup lang="ts">
import { computed, normalizeClass, useAttrs } from 'vue';
// Импорт из ядра компонента напрямую: экспорт в барель ядра подключает координатор.
import { resolveRadioView } from '../../core/Radio';
import type { RadioProps } from './model/types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<RadioProps>(), {
  disabled: false,
});

// v-model без имени: выбранность — единственное значение компонента.
const checked = defineModel<boolean>({ default: false });

const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveRadioView({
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
  // change прилетает только при выборе: уже выбранное радио клик не снимает.
  checked.value = (event.target as HTMLInputElement).checked;
};
</script>

<template>
  <!-- Нативный input внутри label: имя из слота, стрелочная навигация по группе
       и семантика radio — бесплатно от браузера; визуал рисуют спаны. -->
  <!-- biome-ignore lint/a11y/noLabelWithoutControl: label оборачивает нативный input, подпись приходит слотом -->
  <label :class="view.rootClassName">
    <input
      v-bind="inputAttrs"
      :id="id"
      type="radio"
      :class="view.inputClassName"
      :name="name"
      :value="value"
      :checked="view.isChecked"
      :disabled="view.isDisabled"
      @change="onChange"
    />
    <span :class="view.controlClassName" aria-hidden="true">
      <span :class="view.dotClassName"></span>
    </span>
    <span v-if="$slots.default" :class="view.labelClassName"><slot /></span>
  </label>
</template>
