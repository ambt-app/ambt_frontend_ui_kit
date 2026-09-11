import type { HTMLAttributes, ReactNode, Ref } from 'react';
import type { FieldButtonHaspopup, FieldButtonTone } from '../../../core';

export type { FieldButtonHaspopup, FieldButtonTone };

/**
 * Атрибуты — общие для `HTMLElement`, а не кнопочные: в режиме только чтения
 * корень — `<div>`, и хендлеры, типизированные под `HTMLButtonElement`, на него
 * не легли бы.
 *
 * `aria-expanded` и `aria-haspopup` компонент ставит сам из `expanded` и
 * `haspopup`, поэтому их нет в типе: переданные напрямую, они молча
 * перетирались бы — так же `Drawer` убирает хендлеры, которые держит сам.
 */
export interface FieldButtonProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'aria-expanded' | 'aria-haspopup'> {
  /** Подпись над значением: «Доска», «Исполнитель», «Срок», «Метка». */
  label: string;
  /** Значение. Узел, а не строка: потребителю может понадобиться разметка внутри. */
  value: ReactNode;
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
   * на наведение и без `onClick`.
   */
  readOnly?: boolean;
  /** Мутация в полёте: нативный `disabled` у кнопки. В режиме только чтения не действует. */
  disabled?: boolean;
  /**
   * Корень плашки — якорь поповера: по нему считается геометрия, в него
   * возвращается фокус после закрытия (ADR-033). В React 19 `ref` — обычный
   * проп. Тип — `HTMLElement`, потому что в режиме только чтения корень — `<div>`.
   */
  ref?: Ref<HTMLElement>;
}
