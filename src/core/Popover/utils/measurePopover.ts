import { fitPopoverWidth, planPopoverPosition } from '../logic';
import type { PopoverPlan } from '../model/types';
import { readPanelContentHeight } from './readPanelContentHeight';

/**
 * Снимает размеры якоря и панели и считает по ним координаты.
 *
 * Высота панели — полная, без ограничений прошлого плана и по итоговой ширине
 * (`readPanelContentHeight`).
 */
export const measurePopover = (
  anchor: HTMLElement,
  panel: HTMLElement,
  width: number,
): PopoverPlan => {
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  const contentHeight = readPanelContentHeight(panel, fitPopoverWidth(width, viewport.width));
  const rect = anchor.getBoundingClientRect();

  return planPopoverPosition({
    anchor: { top: rect.top, bottom: rect.bottom, left: rect.left },
    viewport,
    width,
    contentHeight,
  });
};
