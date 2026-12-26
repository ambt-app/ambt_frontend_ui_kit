import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import type { FilterChipPopup } from '../../../core/FilterChip';

export type { FilterChipPopup };

export interface FilterChipProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type' | 'aria-pressed'> {
  /** Подпись чипа: «Автор: Т. Алиев», «Есть файл». */
  children?: ReactNode;
  /**
   * Узел кнопки-тела (React 19: `ref` — обычный проп): к нему привязывают `Popover`
   * у чипов с меню.
   */
  ref?: Ref<HTMLButtonElement>;
  /** Фильтр включён: заливка `--ink`, `aria-pressed="true"`. По умолчанию выключен. */
  pressed?: boolean;
  /**
   * Чип открывает диалог, меню или список: справа ▾, на кнопке — `aria-haspopup`. Состояние
   * «открыто» — `aria-expanded` потребителя. Без пропа чип — обычный переключатель.
   */
  popup?: FilterChipPopup;
  /**
   * Снять фильтр: справа кнопка ✕ с этим колбэком. Без него ✕ нет. Рисуется у включённого
   * чипа, как в кадре «Разработка ✕»; показывать ли её выключенному — решает потребитель.
   */
  onDismiss?: () => void;
  /** `aria-label` кнопки ✕. По умолчанию `Remove filter`. */
  dismissLabel?: string;
  /** Класс корня-пилюли (`className` кнопки-тела не нужен: она занимает чип целиком). */
  className?: string;
}
