<script setup lang="ts">
import { CheckIcon, CopyIcon } from '@ambt-app/icons/vue';
import { computed, ref } from 'vue';
import { resolveCodeBlockView, resolveCopyButtonView } from '../../core';
import Button from '../Button';
import { useCopyFeedback } from '../shared/useCopyFeedback';
import type { CodeBlockProps, CopyResult } from './model/types';

/**
 * Блок кода с копированием (K-35): шапка с подписью и «Копировать», ниже код
 * без переноса с горизонтальной прокруткой. Логика вида — в ядре
 * (`core/CodeBlock`), копирование — в `useCopyFeedback`.
 *
 * Код — `<pre>` в фокусе с клавиатуры: длинную строку прокручивают стрелками,
 * а при недоступном буфере он получает фокус и выделение.
 */
const props = defineProps<CodeBlockProps>();
const emit = defineEmits<{
  /** Чем кончилось нажатие «Копировать»: `copied` или `failed` (буфер недоступен). */
  copyResult: [result: CopyResult];
}>();

const codeRef = ref<HTMLPreElement | null>(null);
const { state, copy } = useCopyFeedback(
  () => props.code,
  (result) => emit('copyResult', result),
);

const view = computed(() => resolveCodeBlockView({ state: state.value }));
const button = computed(() =>
  resolveCopyButtonView(state.value, {
    copyLabel: props.copyLabel,
    copiedLabel: props.copiedLabel,
    copyAriaLabel: props.copyAriaLabel,
    copiedAriaLabel: props.copiedAriaLabel,
  }),
);

const onCopy = (): void => {
  void copy(props.code, codeRef.value);
};
</script>

<template>
  <div :class="view.rootClassName">
    <div :class="view.headerClassName">
      <span :class="view.captionClassName">{{ caption }}</span>
      <Button
        variant="ghost"
        size="small"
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
    <!-- biome-ignore lint/a11y/noNoninteractiveTabindex: прокручиваемую вбок область листают стрелками -->
    <pre ref="codeRef" :class="view.codeClassName" tabindex="0"><code>{{ code }}</code></pre>
    <span :class="view.statusClassName" role="status">{{ button.status }}</span>
  </div>
</template>
