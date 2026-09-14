import { fitPopoverWidth } from '../../Popover/logic';
import type { PopoverPlan } from '../../Popover/model/types';
import { readPanelContentHeight } from '../../Popover/utils/readPanelContentHeight';
import {
  isMenuPoint,
  MENU_VIEWPORT_MARGIN,
  MENU_WIDTH,
  planMenuPosition,
  readMenuAnchorRect,
} from '../logic';
import type { MenuAnchor } from '../model/types';

/**
 * Замер меню: полная высота панели и прямоугольник источника.
 *
 * Высота ЗАМЕРЯЕТСЯ, а не оценивается (`estH` прототипа, :2520 и :2532) — как в
 * меню трекера (`Menu.tsx:100`, `:113`). Адаптеры зовут замер на открытии, после
 * каждой смены содержимого (подменю вместо списка — другая высота) и на
 * `resize`.
 */
export const measureMenu = (anchor: MenuAnchor, panel: HTMLElement): PopoverPlan => {
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  const width = fitPopoverWidth(MENU_WIDTH, viewport.width, MENU_VIEWPORT_MARGIN);
  return planMenuPosition({
    rect: readMenuAnchorRect(anchor),
    fromPoint: isMenuPoint(anchor),
    viewport,
    contentHeight: readPanelContentHeight(panel, width),
  });
};
