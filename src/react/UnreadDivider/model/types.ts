import type { HTMLAttributes, ReactNode } from 'react';

export interface UnreadDividerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role'> {
  /**
   * Подпись: «Новые сообщения» / «New messages». Она же имя разделителя для скринридера
   * (`aria-label`), если потребитель не задал своё.
   */
  label: string;
  /** Узел вместо строки в подписи (например, со счётчиком) — имя тогда берётся из `label`. */
  children?: ReactNode;
}
