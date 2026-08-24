import type { HTMLAttributes, ReactNode } from 'react';

/**
 * Пропов, кроме содержимого, нет намеренно: в макете нарисован только сам пузырь.
 * Позиционирование, показ по наведению и таймауты живут у потребителя — так же,
 * как затемнение под Action Sheet «рисуется на экране», а не внутри компонента.
 */
export interface TooltipProps extends HTMLAttributes<HTMLDivElement> {
  /** Текст подсказки: почему пункт выключен. */
  children: ReactNode;
}
