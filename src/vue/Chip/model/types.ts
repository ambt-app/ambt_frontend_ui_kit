export interface ChipProps {
  /** Показывать кнопку закрытия. Если не задано — кнопка есть при наличии обработчика dismiss. */
  dismissible?: boolean;
  /** Точка состояния перед подписью — так чип участника нарисован в прототипе. */
  dot?: boolean;
  /** Отключает чип и кнопку закрытия. */
  disabled?: boolean;
  /** `aria-label` кнопки закрытия. По умолчанию `Remove`. */
  dismissLabel?: string;
}
