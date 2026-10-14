import type { ToastAction, ToastItem, ToastLabels, ToastPosition, ToastType } from '../../../core';

export type { ToastAction, ToastItem, ToastLabels, ToastPosition, ToastType };

export interface ToastProps {
  type?: ToastType;
  title: string;
  description?: string;
  showExpandToggle?: boolean;
  expanded?: boolean;
  exiting?: boolean;
  entering?: boolean;
  closeLabel: string;
  expandLabel: string;
  collapseLabel: string;
  /** Подпись действия — ссылка под описанием («Отменить», WK-24.5). Без неё ссылки нет. */
  actionLabel?: string;
}

export interface ToastViewportProps {
  position?: ToastPosition;
  regionLabel: string;
  items: ToastItem[];
  labels: ToastLabels;
  exitingIds?: ReadonlySet<string> | string[];
  enteringIds?: ReadonlySet<string> | string[];
}

export interface ToastProviderProps {
  position?: ToastPosition;
  /** Мс; `0` — не закрывать автоматически. Дефолт `5000`. */
  duration?: number;
  maxVisible?: number;
  labels: ToastLabels;
}
