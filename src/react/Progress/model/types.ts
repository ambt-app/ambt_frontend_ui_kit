import type { HTMLAttributes } from 'react';

export interface ProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role'> {
  /** Готово — первый отрезок, `--ok`. */
  done: number;
  /** В работе — второй отрезок, `--accent`. */
  inProgress: number;
  /** К выполнению — третий отрезок, `--line`. */
  todo: number;
  /**
   * Полоса — картинка (`role="img"`), и имя ей даёт потребитель: только он знает,
   * что считается («Готово 2 из 5»). Обязателен — без имени картинку не прочесть.
   */
  'aria-label': string;
}
