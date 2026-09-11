import type { FieldButtonHaspopup, FieldButtonTone } from '../../../core';

export type { FieldButtonHaspopup, FieldButtonTone };

/**
 * Якорь поповера в Vue — `$el` экземпляра: корень у плашки один (`<button>`,
 * в режиме только чтения — `<div>`).
 */
export interface FieldButtonProps {
  /** Подпись над значением: «Доска», «Исполнитель», «Срок», «Метка». */
  label: string;
  /** Значение строкой. Слот `value` его перекрывает, когда нужна разметка. */
  value?: string;
  /** Краска значения. По умолчанию `normal` (`--ink`). */
  tone?: FieldButtonTone;
  /** Значение моноширинным 12/400 — метка задачи (прототип :1123). */
  mono?: boolean;
  /**
   * Поповер этой плашки открыт: рамка `--accT` и `aria-expanded="true"`.
   * Состоянием владеет потребитель — у него же живёт поповер.
   */
  expanded?: boolean;
  /** Что открывает плашка → `aria-haspopup`. По умолчанию `dialog`. */
  haspopup?: FieldButtonHaspopup;
  /**
   * Только чтение (архивная задача): статичный `<div>` без каретки, без отклика
   * на наведение и без слушателя `click`.
   */
  readOnly?: boolean;
  /** Мутация в полёте: нативный `disabled` у кнопки. В режиме только чтения не действует. */
  disabled?: boolean;
}
