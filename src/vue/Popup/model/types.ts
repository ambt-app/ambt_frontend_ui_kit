import type { PopupItemTone } from '../../../core/Popup';

export type { PopupItemTone };

export interface PopupItemProps {
  /**
   * Как у Button: тип нативной кнопки объявлен пропом, иначе статический
   * `type="button"` в шаблоне молча съедал бы переданный через attrs `submit`,
   * а React-адаптер его пропускает — API разъехался бы.
   */
  type?: 'button' | 'submit' | 'reset';
  /**
   * Тон подписи. `disabled` из оси Tone в Figma живёт отдельным пропом —
   * как у Button, где состояния макета тоже разложены на variant + disabled.
   */
  tone?: PopupItemTone;
  disabled?: boolean;
  /** Точка категории колонки слева от подписи. */
  dot?: boolean;
  /** Счётчик задач справа. */
  counter?: number | string;
  /** Ключ доски моноширинным. Имя как в React-адаптере, чтобы API совпадал. */
  keyLabel?: string;
}
