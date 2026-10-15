import type { HTMLAttributes, OlHTMLAttributes } from 'react';
import type { ToastAction, ToastItem, ToastLabels, ToastPosition, ToastType } from '../../../core';

export type { ToastAction, ToastItem, ToastLabels, ToastPosition, ToastType };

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
  /** Подпись действия — ссылка под описанием («Отменить», WK-24.5). Без неё ссылки нет. */
  actionLabel?: string;
  onClose?: () => void;
  /** Нажатие действия (`actionLabel`). Закрыть тост — забота вызывающего: так делает `ToastViewport`. */
  onAction?: () => void;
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
  /**
   * Нажато действие тоста: запустить и закрыть — `ToastQueue.runAction` (так
   * делает `ToastProvider`). У уходящего тоста не зовётся.
   */
  onAction?: (id: string) => void;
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
