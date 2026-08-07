/**
 * Пункт навигации — без привязки к роутеру конкретного фреймворка.
 * React-адаптер дополнительно принимает `to` для react-router Link.
 */
export interface MobileHeaderNavItem {
  id: string;
  label: string;
  href?: string;
  active?: boolean;
}

/** Всё, что нужно ядру для расчёта вида MobileHeader. */
export interface MobileHeaderViewInput {
  open?: boolean;
  /** Sticky-бар прилип после скролла (тень). */
  stuck?: boolean;
  hasLogo?: boolean;
  hasItems?: boolean;
  hasLogout?: boolean;
  hasVersion?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface MobileHeaderView {
  className: string;
  showOverlay: boolean;
  toggleAriaExpanded: boolean;
  toggleAriaLabel: string;
  showLogo: boolean;
  showNav: boolean;
  showLogout: boolean;
  showVersion: boolean;
  itemClassName: (active?: boolean) => string;
}
