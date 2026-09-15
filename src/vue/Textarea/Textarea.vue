<script setup lang="ts">
import {
  computed,
  normalizeClass,
  onBeforeUpdate,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
} from 'vue';
import { resolveTextareaView } from '../../core';
import type { TextareaProps } from './model/types';

// Fallthrough attrs иначе сели бы на корневой div, а нужны на самом контроле.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TextareaProps>(), {
  label: undefined,
  error: undefined,
  hint: undefined,
  modelValue: undefined,
  placeholder: undefined,
  disabled: false,
  rows: 4,
  id: undefined,
});

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const attrs = useAttrs();
const slots = useSlots();
const generatedId = useId();

const id = computed(() => props.id ?? generatedId);
const errorId = computed(() => `${id.value}-error`);
const hintId = computed(() => `${id.value}-hint`);
const hasError = computed(() => Boolean(props.error));

/**
 * Передан ли слот `#hint`. Отдельным состоянием, а не чтением `slots` внутри
 * `computed`: объект слотов нереактивен, и вид закешировал бы слот первого
 * рендера — подсказка, появившаяся позже (`<template v-if="…" #hint>`), не
 * нарисовалась бы. Тот же приём у `PopupItem`, `Modal` и `Drawer`.
 */
const hintSlot = shallowRef(Boolean(slots.hint));
onBeforeUpdate(() => {
  hintSlot.value = Boolean(slots.hint);
});
// Слот перекрывает проп, поэтому одного `hint` для решения мало.
const hasHint = computed(() => hintSlot.value || (props.hint !== undefined && props.hint !== ''));

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveTextareaView({
    disabled: props.disabled,
    hasError: hasError.value,
    hasHint: hasHint.value,
    className: consumerClass || undefined,
  });
});

const controlAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  // Подсказка потребителя и id ошибки читаются обе, поэтому id склеиваются.
  // Мержить надо здесь, а не в шаблоне: явный `:aria-describedby` после
  // `v-bind="controlAttrs"` в Vue выигрывает и молча затирает пришедший атрибут.
  // Так же устроен Input.vue и React-адаптер этого же компонента.
  // Порядок id — порядок чтения на экране: описание потребителя, ошибка, подсказка.
  const describedBy = [
    typeof rest['aria-describedby'] === 'string' ? rest['aria-describedby'] : undefined,
    hasError.value ? errorId.value : undefined,
    view.value.showHint ? hintId.value : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  return { ...rest, 'aria-describedby': describedBy || undefined };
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
        @input="onInput"
      />
    </div>

    <p v-if="hasError" :id="errorId" :class="view.errorClassName" role="alert">{{ error }}</p>

    <p v-if="view.showHint" :id="hintId" :class="view.hintClassName">
      <slot name="hint">{{ hint }}</slot>
    </p>
  </div>
</template>
