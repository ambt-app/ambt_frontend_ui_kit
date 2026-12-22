import type { HTMLAttributes } from 'react';

export interface CountBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Число: 1…99 как есть, дальше «99+»; ноль и меньше — значок не рисуется. */
  count: number;
  /**
   * Обводка цветом поверхности — для значка поверх иконки (свёрнутый рейл, колокольчик).
   * Цвет — `--surface`; на другой поверхности обводку задаёт потребитель своим классом. По умолчанию `false`.
   */
  ringed?: boolean;
}
