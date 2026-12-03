import type { HTMLAttributes, ReactNode } from 'react';

export interface TooltipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'content'> {
  /** Текст подсказки. Только строчное содержимое: панель — `span`. */
  content: ReactNode;
  /** К чему подсказка: значок, кнопка, чип. Наведение на него её показывает. */
  children: ReactNode;
  /**
   * Чей фокус с клавиатуры открывает подсказку, если не самого `children`:
   * значок в карточке фокуса не берёт, его берёт карточка. Ему же подсказка
   * становится описанием (`aria-describedby`). Узел, а не ref: появился — пришёл
   * новым значением.
   */
  focusTarget?: HTMLElement | null;
}
