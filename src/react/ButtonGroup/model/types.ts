import type { HTMLAttributes } from 'react';

export interface ButtonGroupProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Применённое состояние плашки: подложку держит группа, а не кнопки внутри —
   * иначе она красилась бы по частям.
   */
  active?: boolean;
}
