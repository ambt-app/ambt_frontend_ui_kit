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
  /**
   * Выключенный пункт остаётся в фокусе: вместо нативного `disabled` на кнопке
   * `aria-disabled="true"`, а щелчок и Enter/пробел гасятся — `@click` не
   * зовётся. Нужен меню с клавиатурой (WAI-ARIA APG): стрелки встают и на
   * погашенный пункт, скринридер читает «недоступно». `MenuItem` ставит его сам.
   * Имя как в React-адаптере.
   */
  focusableWhenDisabled?: boolean;
  /** Точка категории колонки слева от подписи. */
  dot?: boolean;
  /** Счётчик задач справа. */
  counter?: number | string;
  /** Ключ доски моноширинным. Имя как в React-адаптере, чтобы API совпадал. */
  keyLabel?: string;
  /**
   * Подсказка второй строкой под подписью, одной строкой с многоточием: почему
   * пункт погашен («В доске нет колонок — задачу принять некуда»). Читается
   * описанием пункта (`aria-describedby`), в том числе у погашенного, и не
   * гаснет вместе с ним — мелкий текст держит 4.5:1 (ADR-034). Слот `#hint`
   * перекрывает проп. Имя как в React-адаптере.
   */
  hint?: string;
}
