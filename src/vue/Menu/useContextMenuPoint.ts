import { onBeforeUnmount, onMounted } from 'vue';
import {
  acquireContextMenuInputTracker,
  type ContextMenuInputTracker,
  type MenuPoint,
  resolveContextMenuPoint,
} from '../../core';

/**
 * Правило открытия контекстного меню, готовое для `@contextmenu`.
 *
 * Возвращает функцию: событие `contextmenu` → точка, в которой открыть меню,
 * или `null`. Открывает мышь и перо; касание и клавиатура — нет, и системное
 * меню им остаётся (прототип :2211, :2214, :2221; решение владельца 14.09).
 * Когда точка есть, функция уже отменила системное меню (`preventDefault`); по
 * той же пометке внешний обработчик узнаёт, что правый клик взяло вложенное
 * меню, и своё не открывает.
 *
 * ```vue
 * const contextPoint = useContextMenuPoint();
 * const onContextMenu = (event: MouseEvent) => {
 *   const point = contextPoint(event);
 *   if (point) menu.value = { task, anchor: point };
 * };
 * ```
 *
 * Зовётся в `setup`: общий трекер последнего указателя держится, пока компонент
 * смонтирован.
 */
export const useContextMenuPoint = (): ((event: MouseEvent) => MenuPoint | null) => {
  let tracker: ContextMenuInputTracker | null = null;

  onMounted(() => {
    tracker = acquireContextMenuInputTracker(document);
  });

  onBeforeUnmount(() => {
    tracker?.release();
    tracker = null;
  });

  return (event: MouseEvent) => {
    const point = resolveContextMenuPoint(
      {
        clientX: event.clientX,
        clientY: event.clientY,
        defaultPrevented: event.defaultPrevented,
        pointerType: (event as MouseEvent & { pointerType?: unknown }).pointerType,
      },
      tracker?.read() ?? null,
    );
    if (point) {
      event.preventDefault();
    }
    return point;
  };
};
