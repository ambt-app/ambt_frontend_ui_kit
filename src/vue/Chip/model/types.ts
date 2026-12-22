import type { ChipSize } from '../../../core/Chip';

export interface ChipProps {
  /** `md` — чип людей кадра DmModal «Кому»: высота 28, подпись 13, ✕ 24; слот `avatar`. По умолчанию `sm`. */
  size?: ChipSize;
  /** Показывать кнопку закрытия. Если не задано — кнопка есть при наличии обработчика dismiss. */
  dismissible?: boolean;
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
}
