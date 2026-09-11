import { fitPopoverWidth, planPopoverPosition } from '../logic';
import type { PopoverPlan } from '../model/types';

/**
 * Снимает размеры якоря и панели и считает по ним координаты.
 *
 * Панель на момент замера уже в документе: высоту содержимого (строки
 * календаря, число пунктов после фильтра) иначе не узнать. На время чтения с
 * неё снимаются два ограничения и ставятся обратно:
 * - `max-height` — чтобы замер не упёрся в ограничение прошлого плана;
 * - ширина ставится итоговой — высота зависит от переносов, а переносы от
 *   ширины. На первом замере панель ещё без ширины, и без этого мерилась бы
 *   по содержимому.
 *
 * Вызов идёт из layout-эффекта (React) или после `nextTick` (Vue), до отрисовки
 * кадра, — промежуточное состояние на экран не попадает.
 */
export const measurePopover = (
  anchor: HTMLElement,
  panel: HTMLElement,
  width: number,
): PopoverPlan => {
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  const previousMaxHeight = panel.style.maxHeight;
  const previousWidth = panel.style.width;
  // Прокрутку снимаем ДО снятия max-height и возвращаем руками: разжатая
  // панель обнуляет scrollTop, и перезамер на ресайзе сбрасывал бы её в начало.
  const previousScrollTop = panel.scrollTop;
  panel.style.maxHeight = '';
  panel.style.width = `${fitPopoverWidth(width, viewport.width)}px`;

  const styles = getComputedStyle(panel);
  const borders =
    Number.parseFloat(styles.borderTopWidth || '0') +
    Number.parseFloat(styles.borderBottomWidth || '0');
  // scrollHeight включает паддинги, но не рамки; план считаем по border-box.
  const contentHeight = panel.scrollHeight + borders;

  panel.style.maxHeight = previousMaxHeight;
  panel.style.width = previousWidth;
  panel.scrollTop = previousScrollTop;

  const rect = anchor.getBoundingClientRect();

  return planPopoverPosition({
    anchor: { top: rect.top, bottom: rect.bottom, left: rect.left },
    viewport,
    width,
    contentHeight,
  });
};
