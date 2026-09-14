import { type MouseEvent as ReactMouseEvent, useCallback, useEffect, useRef } from 'react';
import {
  acquireContextMenuInputTracker,
  type ContextMenuInputTracker,
  type MenuPoint,
  resolveContextMenuPoint,
} from '../../core';

/**
 * Правило открытия контекстного меню, готовое для `onContextMenu`.
 *
 * Возвращает функцию: событие `contextmenu` → точка, в которой открыть меню,
 * или `null`. Открывает мышь и перо; касание и клавиатура — нет, и системное
 * меню им остаётся (прототип :2211, :2214, :2221; решение владельца 14.09).
 * Когда точка есть, функция уже отменила системное меню (`preventDefault`); по
 * той же пометке внешний обработчик узнаёт, что правый клик взяло вложенное
 * меню, и своё не открывает.
 *
 * ```tsx
 * const contextPoint = useContextMenuPoint();
 * <Card onContextMenu={(event) => {
 *   const point = contextPoint(event);
 *   if (point) setMenu({ task, anchor: point });
 * }} />
 * ```
 *
 * Тип указателя берётся из события, а где движок его не отдаёт — из последнего
 * `pointerdown` документа: хук держит общий трекер, пока смонтирован.
 */
export const useContextMenuPoint = (): ((
  event: ReactMouseEvent<Element> | MouseEvent,
) => MenuPoint | null) => {
  const trackerRef = useRef<ContextMenuInputTracker | null>(null);

  useEffect(() => {
    const tracker = acquireContextMenuInputTracker(document);
    trackerRef.current = tracker;
    return () => {
      tracker.release();
      trackerRef.current = null;
    };
  }, []);

  return useCallback((event: ReactMouseEvent<Element> | MouseEvent) => {
    // У синтетического события React `pointerType` нет — он у нативного.
    const native = 'nativeEvent' in event ? event.nativeEvent : event;
    const point = resolveContextMenuPoint(
      {
        clientX: event.clientX,
        clientY: event.clientY,
        defaultPrevented: event.defaultPrevented,
        pointerType: (native as MouseEvent & { pointerType?: unknown }).pointerType,
      },
      trackerRef.current?.read() ?? null,
    );
    if (point) {
      event.preventDefault();
    }
    return point;
  }, []);
};
