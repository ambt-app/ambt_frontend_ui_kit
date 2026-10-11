<script setup lang="ts">
import { CheckIcon, CopyIcon } from '@ambt-app/icons/vue';
import { computed, ref, useId } from 'vue';
import { hasContent, resolveCopyButtonView, resolveCopyFieldView } from '../../core';
import Button from '../Button';
import { useCopyFeedback } from '../shared/useCopyFeedback';
import type { CopyFieldProps, CopyResult } from './model/types';

/**
 * Поле с копированием (K-34): значение только для чтения моноширинным и
 * «Копировать» рядом. Логика вида — в ядре (`core/CopyField`), копирование — в
 * `useCopyFeedback`.
 *
 * Значение — `role="textbox"` с `aria-readonly` в фокусе с клавиатуры: при
 * недоступном буфере оно получает фокус и выделение, и человек копирует сам.
 */
const props = defineProps<CopyFieldProps>();
const emit = defineEmits<{
  /** Чем кончилось нажатие «Копировать»: `copied` или `failed` (буфер недоступен). */
  copyResult: [result: CopyResult];
}>();

const labelId = useId();
const valueRef = ref<HTMLDivElement | null>(null);
const { state, copy } = useCopyFeedback(
  () => props.value,
  (result) => emit('copyResult', result),
);

const view = computed(() =>
  resolveCopyFieldView({
    state: state.value,
    hasClipboardErrorText: hasContent(props.clipboardErrorText),
  }),
);
const button = computed(() =>
  resolveCopyButtonView(state.value, {
    copyLabel: props.copyLabel,
    copiedLabel: props.copiedLabel,
    copyAriaLabel: props.copyAriaLabel,
    copiedAriaLabel: props.copiedAriaLabel,
  }),
);

const onCopy = (): void => {
  void copy(props.value, valueRef.value);
};
</script>

<template>
  <div :class="view.rootClassName">
    <span v-if="label" :id="labelId" :class="view.labelClassName">{{ label }}</span>
    <p v-if="view.showNotice" :class="view.noticeClassName" role="alert">
      {{ clipboardErrorText }}
    </p>
    <div :class="view.rowClassName">
      <!-- biome-ignore lint/a11y/useSemanticElements: значение переносится по ширине (NF-13.15) — у input переноса нет, а textarea пришлось бы растить скриптом -->
      <div
        ref="valueRef"
        :class="view.valueClassName"
        role="textbox"
        aria-readonly="true"
        :aria-labelledby="label ? labelId : undefined"
        tabindex="0"
      >
        {{ value }}
      </div>
      <Button
        variant="secondary"
        tone="default"
        :class="view.buttonClassName"
        :aria-label="button.ariaLabel"
        @click="onCopy"
      >
        <template #icon>
          <CheckIcon v-if="button.copied" />
          <CopyIcon v-else />
        </template>
        {{ button.label }}
      </Button>
    </div>
    <span :class="view.statusClassName" role="status">{{ button.status }}</span>
  </div>
</template>
