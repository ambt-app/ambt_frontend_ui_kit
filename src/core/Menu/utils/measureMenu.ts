import { fitPopoverWidth } from '../../Popover/logic';
import type { PopoverPlan } from '../../Popover/model/types';
import { readPanelContentHeight } from '../../Popover/utils/readPanelContentHeight';
import {
  isMenuPoint,
  isSameMenuAnchor,
  MENU_VIEWPORT_MARGIN,
  MENU_WIDTH,
  type MenuAnchorRectMemory,
  type MenuPlanPin,
  pinMenuPlan,
  planMenuPosition,
  rememberMenuAnchorRect,
} from '../logic';
import type { MenuAnchor } from '../model/types';

export interface MenuMeasureOptions {
  /**
   * Сторона и верх прошлого плана этого открытия. `null` — план с нуля:
   * открытие, другой источник, изменение окна.
   */
  pin?: MenuPlanPin | null;
  /** Последний прямоугольник источника — на случай якоря, снятого с документа. */
  rectMemory?: MenuAnchorRectMemory | null;
}

export interface MenuMeasurement {
  plan: PopoverPlan;
  /** Что передать следующему перемеру того же открытия. */
  pin: MenuPlanPin;
  rectMemory: MenuAnchorRectMemory;
}

/**
 * Замер меню: полная высота панели и прямоугольник источника.
 *
 * Высота ЗАМЕРЯЕТСЯ, а не оценивается (`estH` прототипа, :2520 и :2532) — как в
 * меню трекера (`Menu.tsx:100`, `:113`). Адаптеры зовут замер на открытии, после
 * каждой смены содержимого (подменю вместо списка — другая высота) и на
 * `resize`. Смена содержимого приходит с `pin` прошлого замера и сторону не
 * перевыбирает (`MenuPlanPin`); `pin` другого источника отбрасывается. Якорь,
 * снятый с документа, мерится по `rectMemory` (`readMenuAnchorRect`).
 */
export const measureMenu = (
  anchor: MenuAnchor,
  panel: HTMLElement,
  { pin = null, rectMemory = null }: MenuMeasureOptions = {},
): MenuMeasurement => {
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  const width = fitPopoverWidth(MENU_WIDTH, viewport.width, MENU_VIEWPORT_MARGIN);
  const remembered = rememberMenuAnchorRect(anchor, rectMemory);
  const kept = pin !== null && isSameMenuAnchor(pin.source, anchor) ? pin : null;
  const plan = planMenuPosition({
    rect: remembered.rect,
    fromPoint: isMenuPoint(anchor),
    viewport,
    contentHeight: readPanelContentHeight(panel, width),
    pin: kept,
  });
  return { plan, pin: kept ?? pinMenuPlan(anchor, remembered.rect, plan), rectMemory: remembered };
};
