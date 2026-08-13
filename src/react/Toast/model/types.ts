import type { HTMLAttributes, OlHTMLAttributes } from 'react';
import type { ToastItem, ToastLabels, ToastPosition, ToastType } from '../../../core';

export type { ToastItem, ToastLabels, ToastPosition, ToastType };

/** Презентационный тост — без очереди и таймеров. */
export interface ToastProps extends HTMLAttributes<HTMLLIElement> {
  type?: ToastType;
  title: string;
  description?: string;
  /** Показать тумблер «Ещё»/«Скрыть» (адаптер измеряет обрезание). */
  showExpandToggle?: boolean;
  expanded?: boolean;
  exiting?: boolean;
  entering?: boolean;
  closeLabel: string;
  expandLabel: string;
  collapseLabel: string;
  onClose?: () => void;
  onExpandChange?: (expanded: boolean) => void;
  onPauseTimer?: () => void;
  onResumeTimer?: () => void;
}

export interface ToastViewportProps extends Omit<OlHTMLAttributes<HTMLOListElement>, 'onPause'> {
  position?: ToastPosition;
  regionLabel: string;
  items: ToastItem[];
  labels: ToastLabels;
  exitingIds?: ReadonlySet<string>;
  enteringIds?: ReadonlySet<string>;
  onDismiss?: (id: string) => void;
  onExpandChange?: (id: string, expanded: boolean) => void;
  onPauseTimer?: (id: string) => void;
  onResumeTimer?: (id: string) => void;
  onExitComplete?: (id: string) => void;
}

export interface ToastProviderProps {
  position?: ToastPosition;
  /** Мс; `0` — не закрывать автоматически. Дефолт `5000`. */
  duration?: number;
  maxVisible?: number;
  labels: ToastLabels;
}
