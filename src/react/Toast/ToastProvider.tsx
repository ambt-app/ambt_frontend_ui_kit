import { type FC, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TOAST_DISMISS_EVENT, TOAST_SHOW_EVENT, type ToastItem, ToastQueue } from '../../core';
import type { ToastProviderProps } from './model/types';
import { ToastViewport } from './ToastViewport';

const PROVIDER_FLAG = '__AMBT_TOAST_PROVIDER__';

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type ProviderFlagWindow = Window & { [PROVIDER_FLAG]?: boolean };

type VisibleToast = ToastItem & { exiting?: boolean };

/**
 * Единственный владелец viewport: создаёт ToastQueue, слушает window-события,
 * рендерит портал в document.body.
 */
export const ToastProvider: FC<ToastProviderProps> = ({
  position = 'bottom-right',
  duration = 5000,
  maxVisible = 3,
  labels,
}) => {
  const [visible, setVisible] = useState<VisibleToast[]>([]);
  const queueRef = useRef<ToastQueue | null>(null);
  const visibleRef = useRef<VisibleToast[]>([]);

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    const flagWindow = window as ProviderFlagWindow;
    // Как у Button: process.env читает бандлер потребителя, у библиотеки import.meta.env нет.
    if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production') {
      if (flagWindow[PROVIDER_FLAG]) {
        console.warn(
          '[ambt-ui-kit] ToastProvider already mounted. Duplicate providers will show each toast twice.',
        );
      }
      flagWindow[PROVIDER_FLAG] = true;
    }

    const queue = new ToastQueue({
      onChange: (next) => {
        setVisible((prev) => {
          const nextIds = new Set(next.map((item) => item.id));
          const reduceMotion = prefersReducedMotion();

          // Уже уходящие, которых нет в очереди — оставляем до animationend.
          const stillExiting = prev.filter((item) => item.exiting && !nextIds.has(item.id));

          // Только что исчезли из очереди — помечаем на exit (или сразу дропаем).
          const newlyGone = prev.filter(
            (item) =>
              !item.exiting && !nextIds.has(item.id) && !stillExiting.some((e) => e.id === item.id),
          );

          const exitingTail = reduceMotion
            ? []
            : [...stillExiting, ...newlyGone.map((item) => ({ ...item, exiting: true as const }))];

          return [
            ...next.map((item) => {
              const prevItem = prev.find((entry) => entry.id === item.id);
              return {
                ...item,
                // Сохраняем expanded из очереди; exiting сбрасываем для живых.
                exiting: false,
                // Если был в prev как exiting — не должен попасть сюда (нет в next).
                expanded: item.expanded ?? prevItem?.expanded ?? false,
              };
            }),
            ...exitingTail,
          ];
        });
      },
      duration,
      maxVisible,
    });
    queueRef.current = queue;

    const onShow = (event: WindowEventMap[typeof TOAST_SHOW_EVENT]) => {
      queue.push(event.detail ?? {});
    };
    const onDismiss = (event: WindowEventMap[typeof TOAST_DISMISS_EVENT]) => {
      const key = event.detail?.key;
      if (key) {
        queue.dismiss(key);
      } else {
        queue.clear();
      }
    };

    window.addEventListener(TOAST_SHOW_EVENT, onShow);
    window.addEventListener(TOAST_DISMISS_EVENT, onDismiss);

    return () => {
      window.removeEventListener(TOAST_SHOW_EVENT, onShow);
      window.removeEventListener(TOAST_DISMISS_EVENT, onDismiss);
      queue.destroy();
      queueRef.current = null;
      if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production') {
        flagWindow[PROVIDER_FLAG] = false;
      }
    };
  }, [duration, maxVisible]);

  const dismissById = useCallback((id: string) => {
    queueRef.current?.dismissById(id);
  }, []);

  const runAction = useCallback((id: string) => {
    queueRef.current?.runAction(id);
  }, []);

  const onExitComplete = useCallback((id: string) => {
    setVisible((current) => current.filter((item) => item.id !== id));
  }, []);

  const onExpandChange = useCallback((id: string, expanded: boolean) => {
    queueRef.current?.setExpanded(id, expanded);
  }, []);

  const onPause = useCallback((id: string) => {
    queueRef.current?.pause(id);
  }, []);

  const onResume = useCallback((id: string) => {
    const item = visibleRef.current.find((entry) => entry.id === id);
    if (!item || item.exiting || item.expanded) {
      return;
    }
    queueRef.current?.resume(id);
  }, []);

  if (typeof document === 'undefined') {
    return null;
  }

  const exitingIds = new Set(visible.filter((item) => item.exiting).map((item) => item.id));
  const enteringIds = new Set(visible.filter((item) => !item.exiting).map((item) => item.id));

  return createPortal(
    <ToastViewport
      position={position}
      regionLabel={labels.regionLabel}
      items={visible}
      labels={labels}
      exitingIds={exitingIds}
      enteringIds={enteringIds}
      onDismiss={dismissById}
      onAction={runAction}
      onExpandChange={onExpandChange}
      onPauseTimer={onPause}
      onResumeTimer={onResume}
      onExitComplete={onExitComplete}
    />,
    document.body,
  );
};
