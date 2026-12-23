import { fitPopoverWidth } from '../../Popover/logic';
import type { PopoverPlan } from '../../Popover/model/types';
import { readPanelContentHeight } from '../../Popover/utils/readPanelContentHeight';
import {
  isMenuPoint,
  isSameMenuAnchor,
  MENU_VIEWPORT_MARGIN,
  type MenuAnchorRectMemory,
  type MenuPlanPin,
  pinMenuPlan,
  planMenuPosition,
  rememberMenuAnchorRect,
  resolveMenuGeometry,
} from '../logic';
import type { MenuAlign, MenuAnchor, MenuVariant } from '../model/types';

export interface MenuMeasureOptions {
  /**
   * Сторона и верх прошлого плана этого открытия. `null` — план с нуля:
   * открытие, другой источник, изменение окна.
   */
  pin?: MenuPlanPin | null;
  /** Последний прямоугольник источника — на случай якоря, снятого с документа. */
  rectMemory?: MenuAnchorRectMemory | null;
  /** Облик панели: от него ширина, по которой мерится высота, и зазор. */
  variant?: MenuVariant;
  /** Край якоря, на котором стоит панель (`MenuAlign`). По умолчанию `end`. */
  align?: MenuAlign;
  /**
   * Блок, по левому и правому краю которого считается положение вместо краёв якоря (AMBT-686).
   * Верх, низ и «внутри» остаются за якорем.
   */
  alignTo?: HTMLElement | null;
}

/** Ширина стороны рамки: без стиля рамки её нет. */
const readBorderWidth = (style: string, width: string): number =>
  style === 'none' || style === 'hidden' ? 0 : Number.parseFloat(width || '0') || 0;

/**
 * Поля и рамка панели по горизонтали — то, что облик `toolbar` кладёт снаружи
 * ширины содержимого 210 (`MENU_TOOLBAR_WIDTH`, прототип :450). Читаются у
 * самой панели, а не повторяют числа стилей: рамка --bw у стилистик разная (у
 * Бетона 2px). Стиль рамки проверяется явно: браузер у `border-style: none`
 * ширину и так обнуляет, а jsdom отдаёт 16px.
 */
const readPanelInset = (panel: HTMLElement): number => {
  const styles = getComputedStyle(panel);
  return (
    (Number.parseFloat(styles.paddingLeft || '0') || 0) +
    (Number.parseFloat(styles.paddingRight || '0') || 0) +
    readBorderWidth(styles.borderLeftStyle, styles.borderLeftWidth) +
    readBorderWidth(styles.borderRightStyle, styles.borderRightWidth)
  );
};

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
  {
    pin = null,
    rectMemory = null,
    variant = 'context',
    align = 'end',
    alignTo = null,
  }: MenuMeasureOptions = {},
): MenuMeasurement => {
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  // Поля и рамку читает только `toolbar`: у `context` ширина 236 уже внешняя.
  const panelInset = variant === 'toolbar' ? readPanelInset(panel) : 0;
  const width = fitPopoverWidth(
    resolveMenuGeometry(variant, panelInset).width,
    viewport.width,
    MENU_VIEWPORT_MARGIN,
  );
  const remembered = rememberMenuAnchorRect(anchor, rectMemory, alignTo);
  const kept = pin !== null && isSameMenuAnchor(pin.source, anchor) ? pin : null;
  const plan = planMenuPosition({
    rect: remembered.rect,
    fromPoint: isMenuPoint(anchor),
    variant,
    align,
    panelInset,
    viewport,
    contentHeight: readPanelContentHeight(panel, width),
    pin: kept,
  });
  return { plan, pin: kept ?? pinMenuPlan(anchor, remembered.rect, plan), rectMemory: remembered };
};
