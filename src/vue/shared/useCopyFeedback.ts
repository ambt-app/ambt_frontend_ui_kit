import { onBeforeUnmount, type Ref, ref, watch } from 'vue';
import {
  COPY_FEEDBACK_MS,
  type CopyResult,
  type CopyState,
  selectForManualCopy,
  writeClipboard,
} from '../../core';

export interface CopyFeedback {
  state: Ref<CopyState>;
  /** Скопировать текст; при недоступном буфере — выделить содержимое `target`. */
  copy: (text: string, target: HTMLElement | null) => Promise<void>;
}

/**
 * Состояние кнопки копирования (K-34, K-35): «Скопировано» на 2 секунды, при
 * недоступном буфере — `failed` и выделенный текст. Новое значение
 * возвращает покой: «Скопировано» относилось к прежнему.
 */
export const useCopyFeedback = (
  value: () => string,
  onResult: (result: CopyResult) => void,
): CopyFeedback => {
  const state = ref<CopyState>('idle');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let unmounted = false;

  watch(value, () => {
    clearTimeout(timer);
    state.value = 'idle';
  });

  onBeforeUnmount(() => {
    unmounted = true;
    clearTimeout(timer);
  });

  const copy = async (text: string, target: HTMLElement | null): Promise<void> => {
    const result = await writeClipboard(text);
    // Ответ буфера пришёл после размонтирования — показывать некому.
    if (unmounted) {
      return;
    }
    clearTimeout(timer);
    if (result === 'copied') {
      state.value = 'copied';
      timer = setTimeout(() => {
        state.value = 'idle';
      }, COPY_FEEDBACK_MS);
    } else {
      state.value = 'failed';
      selectForManualCopy(target);
    }
    onResult(result);
  };

  return { state, copy };
};
