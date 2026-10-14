import { type FC, useEffect, useRef } from 'react';
import { resolveToastViewportView, syncToastTopLayer } from '../../core';
import type { ToastViewportProps } from './model/types';
import { Toast } from './Toast';

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const ToastViewport: FC<ToastViewportProps> = ({
  position = 'bottom-right',
  regionLabel,
  items,
  labels,
  exitingIds,
  enteringIds,
  onDismiss,
  onExpandChange,
  onPauseTimer,
  onResumeTimer,
  onExitComplete,
  className,
  ...rest
}) => {
  const listRef = useRef<HTMLOListElement>(null);
  const view = resolveToastViewportView({ position, className });

  // Верхний слой — см. syncToastTopLayer: без него тост из модалки не виден.
  //
  // Ключ — состав идентификаторов, а не длина и не сам массив. Длина не меняется,
  // когда в одном батче один тост ушёл и другой пришёл, — а заход в слой там
  // нужен: модалку могли открыть поверх вьюпорта, пока висел предыдущий тост.
  // Идентичность массива, наоборот, слишком чувствительна: потребитель вправе
  // передавать `items` инлайном, и тогда эффект бил бы на каждый ре-рендер
  // родителя, без единого нового тоста.
  const topLayerSignal = items.map((item) => item.id).join(',');
  useEffect(() => {
    syncToastTopLayer(listRef.current, topLayerSignal !== '');
  }, [topLayerSignal]);

  useEffect(() => {
    const node = listRef.current;
    if (!node) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      const active = items.filter((item) => !exitingIds?.has(item.id));
      if (active.length === 0) {
        return;
      }
      // Верхний в стеке (column-reverse) — последний в массиве.
      const top = active[active.length - 1];
      if (top) {
        onDismiss?.(top.id);
      }
    };

    node.addEventListener('keydown', onKeyDown);
    return () => node.removeEventListener('keydown', onKeyDown);
  }, [items, exitingIds, onDismiss]);

  // Reduced motion: exit-класс без анимации — сразу снимаем.
  useEffect(() => {
    if (!prefersReducedMotion() || !exitingIds || exitingIds.size === 0) {
      return;
    }
    for (const id of exitingIds) {
      onExitComplete?.(id);
    }
  }, [exitingIds, onExitComplete]);

  return (
    // Список тостов: ol + region по a11y-контракту плана (не section).
    // biome-ignore lint/a11y/useSemanticElements: ol role=region — явный контракт viewport
    <ol
      {...rest}
      ref={listRef}
      className={view.className}
      role="region"
      aria-label={regionLabel}
      tabIndex={-1}
    >
      {items.map((item) => {
        const exiting = exitingIds?.has(item.id) ?? false;
        const entering = enteringIds?.has(item.id) ?? false;
        const title = item.title || labels.defaultTitle;

        return (
          <Toast
            key={item.id}
            type={item.type}
            title={title}
            description={item.description}
            expanded={item.expanded}
            exiting={exiting}
            entering={entering}
            closeLabel={labels.close}
            expandLabel={labels.expand}
            collapseLabel={labels.collapse}
            actionLabel={item.action?.label}
            onAction={() => {
              // Сначала действие, потом закрыть: «Отменить» не должен остаться
              // висеть на экране, пока потребитель отменяет.
              item.action?.onClick();
              onDismiss?.(item.id);
            }}
            onClose={() => onDismiss?.(item.id)}
            onExpandChange={(next) => onExpandChange?.(item.id, next)}
            onPauseTimer={() => onPauseTimer?.(item.id)}
            onResumeTimer={() => onResumeTimer?.(item.id)}
            onExitComplete={() => onExitComplete?.(item.id)}
          />
        );
      })}
    </ol>
  );
};
