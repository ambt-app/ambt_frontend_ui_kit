<script setup lang="ts">
import { EyeIcon } from '@ambt-app/icons/vue';
import { computed, getCurrentInstance, normalizeClass, ref, useAttrs, useId } from 'vue';
import { resolveInputView } from '../../core';
import type { InputProps } from './model/types';

// Attrs должны попасть на <input>, а не на корневой div.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<InputProps>(), {
  type: 'text',
  variant: 'default',
  disabled: false,
  // Иначе Vue Boolean-проп без значения станет `false`, и uncontrolled сломается.
  passwordVisible: undefined,
});

const emit = defineEmits<{
  'update:passwordVisible': [visible: boolean];
}>();

const modelValue = defineModel<string | number | undefined>();

const attrs = useAttrs();
const generatedId = useId();
const uncontrolledVisible = ref(false);
const instance = getCurrentInstance();

const id = computed(() => props.id ?? generatedId);
const errorId = computed(() => `${id.value}-error`);

/**
 * Controlled, если родитель реально передал `passwordVisible` / `password-visible`
 * (в т.ч. `false`). Boolean-пропы Vue иначе всегда «заданы» как `false`.
 */
const isVisibilityControlled = computed(() => {
  const vnodeProps = instance?.vnode.props;
  if (!vnodeProps) {
    return props.passwordVisible !== undefined;
  }
  return 'passwordVisible' in vnodeProps || 'password-visible' in vnodeProps;
});

const passwordVisible = computed(() => {
  if (isVisibilityControlled.value) {
    return Boolean(props.passwordVisible);
  }
  return uncontrolledVisible.value;
});

const setPasswordVisible = (visible: boolean) => {
  if (!isVisibilityControlled.value) {
    uncontrolledVisible.value = visible;
  }
  emit('update:passwordVisible', visible);
};

const hasError = computed(() => Boolean(props.error));

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveInputView({
    type: props.type,
    variant: props.variant,
    disabled: props.disabled,
    hasError: hasError.value,
    passwordVisible: passwordVisible.value,
    className: consumerClass || undefined,
  });
});

const controlAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  const describedBy = [
    typeof rest['aria-describedby'] === 'string' ? rest['aria-describedby'] : undefined,
    hasError.value ? errorId.value : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  return {
    ...rest,
    id: id.value,
    name: props.name,
    placeholder: props.placeholder,
    autocomplete: props.autocomplete,
    type: view.value.inputType,
    disabled: view.value.isDisabled,
    class: view.value.controlClassName,
    'aria-invalid': hasError.value || undefined,
    'aria-describedby': describedBy || undefined,
  };
});

const onToggle = () => {
  setPasswordVisible(!passwordVisible.value);
};
</script>

<template>
  <div :class="view.rootClassName">
    <label v-if="label" :class="view.labelClassName" :for="id">
      {{ label }}
    </label>

    <div :class="view.fieldClassName">
      <input v-bind="controlAttrs" v-model="modelValue" />

      <button
        v-if="view.showToggle"
        type="button"
        :class="view.toggleClassName"
        :disabled="view.isDisabled"
        :tabindex="view.isDisabled ? -1 : undefined"
        :aria-label="passwordVisible ? 'Hide password' : 'Show password'"
        :aria-pressed="passwordVisible"
        @click="onToggle"
      >
        <EyeIcon :width="20" :height="20" />
      </button>
    </div>

    <p v-if="hasError" :id="errorId" :class="view.errorClassName" role="alert">
      {{ error }}
    </p>
  </div>
</template>
