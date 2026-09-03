export interface ChipProps {
  /** Показывать кнопку закрытия. Если не задано — кнопка есть при наличии обработчика dismiss. */
  dismissible?: boolean;
  /** Отключает чип и кнопку закрытия. */
  /** Точка состояния перед подписью — так чип участника нарисован в прототипе. */
  dot?: boolean;
  disabled?: boolean;
  /** `aria-label` кнопки закрытия. По умолчанию `Remove`. */
  dismissLabel?: string;
}
