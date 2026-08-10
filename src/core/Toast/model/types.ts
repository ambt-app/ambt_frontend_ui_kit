export type ToastType = 'success' | 'error' | 'warning' | 'info';

export type ToastPosition = 'bottom-right';

/** Параметры вызова `toast.show(...)` / payload события `ambt:toast:v1`. */
export interface ToastOptions {
  type?: ToastType;
  title?: string;
  description?: string;
  /** Мс; `0` — не закрывать автоматически. У `error` дефолт `0`, иначе `5000`. */
  duration?: number;
  /** Дедуп + хэндл для `toast.dismiss(key)`. */
  key?: string;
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
