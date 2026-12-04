import type { ButtonHTMLAttributes, ReactNode } from 'react';

/**
 * Ячейка-триггер пикера в строке таблицы (ADR-086, р. 9; NF-25). Остальные
 * атрибуты ложатся на `<button>`; `ref` — тоже на него (якорь пикера).
 */
export interface CellButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'type' | 'aria-haspopup' | 'aria-expanded' | 'aria-busy'
  > {
  /** Значение ячейки, как без правки: текст, срок, имя. Обрезается многоточием. */
  children?: ReactNode;
  /** Значок перед значением; без `children` — только значок («Приоритет»). */
  icon?: ReactNode;
  /** Что открывает: меню колонок, список, календарь. */
  haspopup: 'menu' | 'listbox' | 'dialog';
  /** Пикер открыт: `aria-expanded` и рамка --accT. */
  open?: boolean;
  /** Правка сохраняется: `aria-busy`, индикатор вместо шеврона. Нажатия не блокирует. */
  saving?: boolean;
  /**
   * Имя: поле и значение — «Исполнитель: Т. Алиев». Обязательно: подписи у
   * ячейки нет, а заголовок столбца скринридер у кнопки не читает.
   */
  'aria-label': string;
}
