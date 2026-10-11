import { useCallback, useEffect, useRef, useState } from 'react';
import {
  COPY_FEEDBACK_MS,
  type CopyResult,
  type CopyState,
  selectForManualCopy,
  writeClipboard,
} from '../../core';

export interface CopyFeedback {
  state: CopyState;
  /** Скопировать текст; при недоступном буфере — выделить содержимое `target`. */
  copy: (text: string, target: HTMLElement | null) => Promise<void>;
}

/**
 * Состояние кнопки копирования (K-34, K-35): «Скопировано» на 2 секунды, при
 * недоступном буфере — `failed` и выделенный текст. Новое значение
 * возвращает покой: «Скопировано» относилось к прежнему.
 */
export const useCopyFeedback = (
  value: string,
  onCopyResult: ((result: CopyResult) => void) | undefined,
): CopyFeedback => {
  const [state, setState] = useState<CopyState>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mountedRef = useRef(false);
  /** Свежий обработчик без перезапуска `copy` на каждый рендер потребителя. */
  const onResultRef = useRef(onCopyResult);
  onResultRef.current = onCopyResult;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimeout(timerRef.current);
    };
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: значение в теле не читается, его смена и есть повод
  useEffect(() => {
    clearTimeout(timerRef.current);
    setState('idle');
  }, [value]);

  const copy = useCallback(async (text: string, target: HTMLElement | null): Promise<void> => {
    const result = await writeClipboard(text);
    // Ответ буфера пришёл после размонтирования — показывать некому.
    if (!mountedRef.current) {
      return;
    }
    clearTimeout(timerRef.current);
    if (result === 'copied') {
      setState('copied');
      timerRef.current = setTimeout(() => setState('idle'), COPY_FEEDBACK_MS);
    } else {
      setState('failed');
      selectForManualCopy(target);
    }
    onResultRef.current?.(result);
  }, []);

  return { state, copy };
};
