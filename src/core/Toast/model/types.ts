export type ToastType = 'success' | 'error' | 'warning' | 'info';

export type ToastPosition = 'bottom-right';

/**
 * Действие тоста — ссылка под описанием: «Отменить» у «Страница в корзине»
 * (WK-24.5, WK-31.1, AMBT-112). Нажатие зовёт `onClick` и закрывает тост.
 * Через событие `ambt:toast:v1` функция проходит как есть: хост и ремоуты живут
 * в одном окне, `detail` не сериализуется.
 */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

/** Параметры вызова `toast.show(...)` / payload события `ambt:toast:v1`. */
export interface ToastOptions {
  type?: ToastType;
  title?: string;
  description?: string;
  /** Мс; `0` — не закрывать автоматически. Дефолт `5000` для всех типов. */
  duration?: number;
  /** Дедуп + хэндл для `toast.dismiss(key)`. */
  key?: string;
  /** Действие — ссылка под описанием (см. `ToastAction`). */
  action?: ToastAction;
}

/** Локализуемые строки — кит без i18n, как `toggleAriaLabel` у MobileHeader. */
export interface ToastLabels {
  /** aria-label региона viewport. */
  regionLabel: string;
  /** Подставляется, когда `title` не передан (макет Has Title=false). */
  defaultTitle: string;
  /** aria-label крестика. */
  close: string;
  /** Ссылка «Ещё» при обрезанном описании. */
  expand: string;
  /** Ссылка «Скрыть» в раскрытом состоянии. */
  collapse: string;
}

/** Элемент очереди: внутренний id раздаёт ToastQueue. */
export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  duration: number;
  key?: string;
  action?: ToastAction;
  expanded: boolean;
}

/** Всё, что нужно ядру для расчёта вида одного тоста. */
export interface ToastViewInput {
  type?: ToastType;
  /** Есть ли непустое описание. */
  hasDescription?: boolean;
  /** Описание реально обрезано (scrollHeight > clientHeight) или уже раскрыто. */
  showExpandToggle?: boolean;
  expanded?: boolean;
  /** Идёт exit-анимация. */
  exiting?: boolean;
  /** Только что появился — enter-анимация. */
  entering?: boolean;
  className?: string;
}

/** Готовая модель для рендера одного тоста. */
export interface ToastView {
  className: string;
  role: 'alert' | 'status';
  accentClassName: string;
  iconClassName: string;
  expandClassName: string;
  showDescription: boolean;
  showExpandToggle: boolean;
  expandLabelKey: 'expand' | 'collapse';
}

/** Всё, что нужно ядру для расчёта вида viewport. */
export interface ToastViewportViewInput {
  position?: ToastPosition;
  className?: string;
}

/** Готовая модель для рендера viewport. */
export interface ToastViewportView {
  className: string;
}
