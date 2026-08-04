import type { HTMLAttributes, ReactNode } from 'react';
import type { MobileHeaderNavItem } from '../../../core';

export interface ReactMobileHeaderNavItem extends MobileHeaderNavItem {
  /**
   * Если задан — рендерит react-router `Link` вместо `<a>` / div.
   * Для навигации: средняя кнопка мыши / копирование ссылки работают.
   */
  to?: string;
}

export interface MobileHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Controlled: меню открыто. */
  open: boolean;
  /** Вызывается при клике по toggle с новым значением open. */
  onOpenChange: (open: boolean) => void;
  /** Текст бренда рядом с логотипом. */
  title?: string;
  /** Mark 48×48. Без значения — дефолтный Ambit mark. */
  logo?: ReactNode;
  /** Иконка hamburger (меню закрыто). */
  menuIcon?: ReactNode;
  /** Иконка close (меню открыто). */
  closeIcon?: ReactNode;
  /** Пункты навигации в overlay. */
  items?: ReactMobileHeaderNavItem[];
  /** Подпись версии внизу overlay. */
  version?: string;
  /** Текст кнопки выхода. */
  logoutLabel?: string;
  /** Иконка слева от logoutLabel. */
  logoutIcon?: ReactNode;
  /** Клик по Log Out. */
  onLogout?: () => void;
}
