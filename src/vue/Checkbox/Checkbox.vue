<script setup lang="ts">
import { CheckIcon } from '@ambt-app/icons/vue';
import { computed, normalizeClass, useAttrs } from 'vue';
import { resolveCheckboxView } from '../../core';
import type { CheckboxProps } from './model/types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxProps>(), {
  disabled: false,
  presentation: false,
  // Иначе Vue Boolean-проп без значения станет `false`, и uncontrolled сломается.
  checked: undefined,
});

const checked = defineModel<boolean>('checked', { default: false });

const attrs = useAttrs();

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveCheckboxView({
    checked: checked.value,
    disabled: props.disabled,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  if (props.presentation) {
    return {
      class: view.value.rootClassName,
    };
  }
  return {
    ...rest,
    id: props.id,
    type: 'button' as const,
    role: 'checkbox',
    'aria-checked': view.value.isChecked,
    disabled: view.value.isDisabled,
    class: view.value.rootClassName,
  };
});

const onToggle = () => {
  if (!props.presentation && !view.value.isDisabled) {
    checked.value = !checked.value;
  }
};
</script>

<template>
  <button v-if="!presentation" type="button" v-bind="rootAttrs" @click="onToggle">
    <span :class="view.controlClassName" aria-hidden="true">
      <span :class="view.iconClassName">
        <CheckIcon :width="12" :height="12" />
      </span>
    </span>
    <span v-if="label" :class="view.labelClassName">{{ label }}</span>
    <input
      v-if="name"
      type="checkbox"
      :name="name"
      :value="value"
      :checked="view.isChecked"
      :disabled="view.isDisabled"
      tabindex="-1"
      aria-hidden="true"
      readonly
      style="position: absolute; opacity: 0; pointer-events: none; width: 0; height: 0"
    />
  </button>
  <span v-else v-bind="rootAttrs">
    <span :class="view.controlClassName" aria-hidden="true">
      <span :class="view.iconClassName">
        <CheckIcon :width="12" :height="12" />
      </span>
    </span>
    <span v-if="label" :class="view.labelClassName">{{ label }}</span>
  </span>
</template>
