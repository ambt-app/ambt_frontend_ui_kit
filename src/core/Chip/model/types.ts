/**
 * `sm` — чип в поле мультивыбора (по умолчанию). `md` — чип людей кадра DmModal «Кому»: высота 28,
 * подпись 13, подложка `--surface`, слева аватар 24 (слот `avatar`), ✕ 24.
 */
export type ChipSize = 'sm' | 'md';

/** Всё, что нужно ядру для расчёта вида Chip, без типов конкретного фреймворка. */
export interface ChipViewInput {
  size?: ChipSize;
  /** Показывать кнопку закрытия. */
  dismissible?: boolean;
  /** Точка состояния перед подписью — так чип участника нарисован в прототипе. */
  dot?: boolean;
  disabled?: boolean;
  /** Ушедший человек: пунктир и серый цвет, чип остаётся читаемым (кадр CH-3.8.3). */
  gone?: boolean;
  /** Гасится только кнопка закрытия, сам чип остаётся как есть. */
  dismissDisabled?: boolean;
  className?: string;
}

/** Готовая модель для рендера: адаптеру остаётся разложить её по атрибутам. */
export interface ChipView {
  avatarClassName: string;
  rootClassName: string;
  dotClassName: string;
  labelClassName: string;
  dismissClassName: string;
  showDot: boolean;
  showDismiss: boolean;
  /** Чип погашен целиком (`disabled`). */
  isDisabled: boolean;
  /** Кнопка закрытия погашена: чип целиком (`disabled`) или только она (`dismissDisabled`). */
  isDismissDisabled: boolean;
}
