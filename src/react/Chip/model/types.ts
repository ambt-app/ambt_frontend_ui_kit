import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

import type { ChipSize } from '../../../core/Chip';

export interface ChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Текст чипа. */
  children?: ReactNode;
  /**
   * Показывать кнопку закрытия. Если не задано — кнопка есть при наличии `onDismiss`.
   */
  dismissible?: boolean;
  /** Колбэк удаления; без него кнопка закрытия неактивна/скрыта (см. `dismissible`). */
  onDismiss?: () => void;
  /**
   * `md` — чип людей кадра DmModal «Кому»: высота 28, подпись 13, ✕ 24. По умолчанию `sm` (поле мультивыбора).
   */
  size?: ChipSize;
  /** Заглушка аватара перед подписью (у `size="md"` — `Avatar size={24}`); слот размера не задаёт. */
  avatar?: ReactNode;
  /** Точка состояния перед подписью — так чип участника нарисован в прототипе. */
  dot?: boolean;
  /** Отключает чип и кнопку закрытия. */
  disabled?: boolean;
  /** Ушедший человек: пунктир и серый цвет (кадр CH-3.8.3). Чип и ✕ остаются активными. */
  gone?: boolean;
  /** Гасится только кнопка ✕, сам чип остаётся как есть (в отличие от `disabled`). */
  dismissDisabled?: boolean;
  /** `aria-label` кнопки закрытия. По умолчанию `Remove`. */
  dismissLabel?: string;
  /** Пропы кнопки закрытия (поверх внутренних). */
  dismissButtonProps?: ButtonHTMLAttributes<HTMLButtonElement>;
}
