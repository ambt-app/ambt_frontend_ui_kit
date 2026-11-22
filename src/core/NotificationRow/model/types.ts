import type { TaskChipType } from '../../TaskChip/model/types';

/** Тип задачи — красит иконку 14 второй строки, как у чипа задачи (K-18). */
export type NotificationRowTaskType = TaskChipType;

/**
 * Чем строка начинается (K-15, NF-11):
 * - `avatar` — плашка актёра 32 (последнего в группе);
 * - `system` — плашка «Системы» со значком продукта: «Система · срок завтра»;
 * - `unknown` — незнакомый продукт или вид (ADR-065, р. 10): плашка с
 *   колокольчиком, первая строка — общий текст «Новое уведомление».
 */
export type NotificationRowLead = 'avatar' | 'system' | 'unknown';

export interface NotificationRowViewInput {
  unread?: boolean;
  type?: NotificationRowTaskType;
  /** Отрывок с чипами, а не голым текстом — межстрочный 1.6. */
  richQuote?: boolean;
  className?: string;
}

export interface NotificationRowView {
  className: string;
  typeClassName: string;
  quoteClassName: string;
}

export interface NotificationRowLeadInput {
  hasAvatar: boolean;
  hasProductIcon: boolean;
}
