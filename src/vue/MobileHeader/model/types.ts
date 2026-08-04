import type { MobileHeaderNavItem } from '../../../core';

export interface VueMobileHeaderNavItem extends MobileHeaderNavItem {
  /**
   * Если задан — рендерит vue-router `RouterLink` вместо `<a>` / div.
   */
  to?: string;
}

export interface MobileHeaderProps {
  /** Controlled: меню открыто. */
  open: boolean;
  /** Текст бренда рядом с логотипом. */
  title?: string;
  /** Пункты навигации в overlay. */
  items?: VueMobileHeaderNavItem[];
  /** Подпись версии внизу overlay. */
  version?: string;
  /** Текст кнопки выхода. */
  logoutLabel?: string;
}
