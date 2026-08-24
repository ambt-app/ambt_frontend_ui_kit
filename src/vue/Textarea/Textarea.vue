<script setup lang="ts">
import { computed, normalizeClass, useAttrs, useId } from 'vue';
import { resolveTextareaView } from '../../core';
import type { TextareaProps } from './model/types';

// Fallthrough attrs иначе сели бы на корневой div, а нужны на самом контроле.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TextareaProps>(), {
  label: undefined,
  error: undefined,
  modelValue: undefined,
  placeholder: undefined,
  disabled: false,
  rows: 4,
  id: undefined,
});

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const attrs = useAttrs();
const generatedId = useId();

const id = computed(() => props.id ?? generatedId);
const errorId = computed(() => `${id.value}-error`);
const hasError = computed(() => Boolean(props.error));

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveTextareaView({
    disabled: props.disabled,
    hasError: hasError.value,
    className: consumerClass || undefined,
  });
});

const controlAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const onInput = (event: Event) => {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value);
};
</script>

<template>
  <div :class="view.rootClassName">
    <label v-if="label" :class="view.labelClassName" :for="id">{{ label }}</label>

    <div :class="view.fieldClassName">
      <textarea
        v-bind="controlAttrs"
        :id="id"
        :class="view.controlClassName"
        :rows="rows"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="view.isDisabled"
        :aria-invalid="hasError || undefined"
        :aria-describedby="hasError ? errorId : undefined"
        @input="onInput"
      />
    </div>

    <p v-if="hasError" :id="errorId" :class="view.errorClassName" role="alert">{{ error }}</p>
  </div>
</template>
