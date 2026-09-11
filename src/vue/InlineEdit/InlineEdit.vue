<script setup lang="ts">
import { computed, normalizeClass, onMounted, ref, useAttrs, useId, watch } from 'vue';
import {
  resolveInlineEditCommitValue,
  resolveInlineEditKey,
  resolveInlineEditView,
} from '../../core';
import type { InlineEditProps } from './model/types';

/**
 * Правка на месте (прототип :1095–:1107): текст в покое ↔ поле той же геометрии.
 *
 * Управляемый целиком: черновик — `v-model`, режим — `v-model:editing`. На сервер
 * компонент ничего не отправляет: фиксация лишь закрывает поле, запись — дело
 * потребителя (в карточке задачи — «Сохранить»).
 */

// Корень у трёх состояний свой, поэтому атрибуты потребителя раскладываются явно.
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<InlineEditProps>(), {
  variant: 'title',
  multiline: false,
  placeholder: undefined,
  fieldLabel: undefined,
  emptyText: undefined,
  hint: undefined,
  required: false,
  editLabel: undefined,
  readOnly: false,
});
const emit = defineEmits<{
  /** Каждый ввод, откат по Esc к снимку и возврат снимка у `required`. */
  'update:modelValue': [value: string];
  /** Вход в правку (щелчок, Enter или Space на кнопке покоя) и выход из неё. */
  'update:editing': [editing: boolean];
}>();
const attrs = useAttrs();
const descriptionId = useId();
const hintId = useId();

const triggerRef = ref<HTMLButtonElement | null>(null);
const fieldRef = ref<HTMLInputElement | HTMLTextAreaElement | null>(null);
/** Значение на входе в правку (прототип :2678–2679, `tkEditOrig`) — к нему откатывает Esc. */
let snapshot = props.modelValue;
/**
 * Правка уже покинута. Поле снимают с документа, пока оно в фокусе, и часть
 * браузеров отдаёт на это `blur`: без флага он зафиксировал бы правку второй
 * раз — а после Esc вернул бы в черновик только что отменённое.
 */
let left = false;
/** Выход был с клавиатуры: фокус вернётся на кнопку покоя. */
let restoreFocus = false;

// Архив — только чтение: `editing` без права на правку ничего не открывает.
const isEditing = computed(() => props.editing && !props.readOnly);

const view = computed(() => {
  const consumerClass = normalizeClass(attrs.class as string | Record<string, unknown> | unknown[]);
  return resolveInlineEditView({
    variant: props.variant,
    multiline: props.multiline,
    value: props.modelValue,
    emptyText: props.emptyText,
    placeholder: props.placeholder,
    editLabel: props.editLabel,
    className: consumerClass || undefined,
  });
});

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, class: view.value.rootClassName };
});

/** Вход в правку: снимок, фокус и каретка в конец (прототип :2066). */
const enter = (): void => {
  snapshot = props.modelValue;
  left = false;
  restoreFocus = false;
  const field = fieldRef.value;
  if (field && document.activeElement !== field) {
    field.focus();
    const end = field.value.length;
    field.setSelectionRange(end, end);
  }
};

// `post` — после патча: поле уже в документе, кнопка покоя — тоже.
watch(
  isEditing,
  (now) => {
    if (now) {
      enter();
      return;
    }
    // Только после Enter, Mod+Enter и Esc. После ухода фокуса он уже там, куда
    // щёлкнули (плашка, поповер), и перехватывать его нельзя.
    if (restoreFocus) {
      restoreFocus = false;
      triggerRef.value?.focus();
    }
  },
  { flush: 'post' },
);

onMounted(() => {
  if (isEditing.value) {
    enter();
  }
});

const leave = (next: string): void => {
  left = true;
  if (next !== props.modelValue) {
    emit('update:modelValue', next);
  }
  emit('update:editing', false);
};

const commitValue = (): string =>
  resolveInlineEditCommitValue({ value: props.modelValue, snapshot, required: props.required });

const onInput = (event: Event): void => {
  emit('update:modelValue', (event.target as HTMLInputElement | HTMLTextAreaElement).value);
};

// Уход фокуса фиксирует правку (прототип :2682).
const onBlur = (): void => {
  if (!left) {
    leave(commitValue());
  }
};

const onKeydown = (event: KeyboardEvent): void => {
  const action = resolveInlineEditKey({
    key: event.key,
    multiline: props.multiline,
    metaKey: event.metaKey,
    ctrlKey: event.ctrlKey,
    isComposing: event.isComposing,
    keyCode: event.keyCode,
  });
  if (action === 'none') {
    return;
  }
  // Обработанное нажатие — наше. Enter не вставит перенос и не отправит форму,
  // а Esc не закроет шторку: она пропускает Esc с `defaultPrevented` (коммит
  // 1674fde). `stopPropagation` не нужен — он заглушил бы и прочих слушателей
  // документа.
  event.preventDefault();
  restoreFocus = true;
  leave(action === 'commit' ? commitValue() : snapshot);
};
</script>

<template>
  <div v-if="readOnly" v-bind="rootAttrs">
    <div :class="view.textClassName" v-text="view.displayText" />
  </div>
  <div v-else-if="isEditing" v-bind="rootAttrs">
    <textarea
      v-if="multiline"
      ref="fieldRef"
      :class="view.fieldClassName"
      rows="4"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-label="fieldLabel"
      :aria-describedby="hint ? hintId : undefined"
      @input="onInput"
      @blur="onBlur"
      @keydown="onKeydown"
    />
    <input
      v-else
      ref="fieldRef"
      type="text"
      :class="view.fieldClassName"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-label="fieldLabel"
      :aria-describedby="hint ? hintId : undefined"
      @input="onInput"
      @blur="onBlur"
      @keydown="onKeydown"
    />
    <div v-if="hint" :id="hintId" :class="view.hintClassName">{{ hint }}</div>
  </div>
  <div v-else v-bind="rootAttrs">
    <!-- `v-text`, а не интерполяция: у описания `white-space: pre-wrap`, и отступы
         шаблона вокруг `{{ }}` встали бы в покое пробелами. -->
    <button
      ref="triggerRef"
      type="button"
      :class="view.triggerClassName"
      :title="editLabel"
      :aria-describedby="view.describeTrigger ? descriptionId : undefined"
      @click="emit('update:editing', true)"
      v-text="view.displayText"
    />
    <!-- Скрытый узел читается описанием: `aria-describedby` берёт текст и у `hidden`. -->
    <span v-if="view.describeTrigger" :id="descriptionId" hidden>{{ editLabel }}</span>
  </div>
</template>
