import type { TooltipPlan, TooltipPlanInput } from './model/types';

/** Зазор между значком и панелью — по кадрам NF-18.40…18.42. */
export const TOOLTIP_GAP = 6;
/** Панель выступает влево от значка: текст стоит под ним, а не правее. */
export const TOOLTIP_OFFSET = 8;
/** Отступ от края окна. */
export const TOOLTIP_VIEWPORT_MARGIN = 8;
/** Пауза до показа от наведения: курсор, едущий мимо, панелей не зажигает. */
export const TOOLTIP_OPEN_DELAY = 250;
/** Пауза до скрытия: за неё курсор переходит со значка на панель (WCAG 1.4.13). */
export const TOOLTIP_CLOSE_DELAY = 120;

/**
 * Место панели: под значком, а не помещается — над ним. По горизонтали прижата
 * к окну. Сторона с местом сверху берётся, только если там просторнее.
 */
export const planTooltipPosition = ({
  anchor,
  viewport,
  width,
  height,
}: TooltipPlanInput): TooltipPlan => {
  const below = viewport.height - TOOLTIP_VIEWPORT_MARGIN - anchor.bottom - TOOLTIP_GAP;
  const above = anchor.top - TOOLTIP_GAP - TOOLTIP_VIEWPORT_MARGIN;
  const placement = height > below && above > below ? 'top' : 'bottom';
  const maxLeft = viewport.width - TOOLTIP_VIEWPORT_MARGIN - width;
  return {
    left: Math.max(TOOLTIP_VIEWPORT_MARGIN, Math.min(anchor.left - TOOLTIP_OFFSET, maxLeft)),
    top: placement === 'bottom' ? anchor.bottom + TOOLTIP_GAP : anchor.top - TOOLTIP_GAP - height,
    placement,
  };
};
