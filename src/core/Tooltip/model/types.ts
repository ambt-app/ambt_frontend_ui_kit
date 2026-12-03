import type { PopoverAnchor, PopoverViewport } from '../../Popover/model/types';

export interface TooltipPlanInput {
  anchor: PopoverAnchor;
  viewport: PopoverViewport;
  /** Замеренные размеры панели. */
  width: number;
  height: number;
}

export interface TooltipPlan {
  left: number;
  top: number;
  placement: 'bottom' | 'top';
}

/** Узлы подсказки и чей фокус её открывает. */
export interface TooltipControlInput {
  /** Обёртка: наведение на неё показывает подсказку. Панель лежит внутри. */
  root: HTMLElement;
  /** Панель `role="tooltip"` с `id`. */
  panel: HTMLElement;
  /**
   * Элемент, фокус которого с клавиатуры открывает подсказку и которому она —
   * описание. Значок в карточке фокуса не берёт — его берёт карточка. Нет — сам
   * обёрнутый элемент (первый ребёнок обёртки).
   */
  focusTarget?: HTMLElement | null;
}
