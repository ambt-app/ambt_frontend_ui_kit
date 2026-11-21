import { notificationRowClassNames } from './classNames';
import type {
  NotificationRowLead,
  NotificationRowLeadInput,
  NotificationRowTaskType,
  NotificationRowView,
  NotificationRowViewInput,
} from './model/types';

/**
 * Строка уведомления (K-15; `NotifPanel`, NF-11.1…11.19): актёр или значок
 * продукта, «кто · что», задача с иконкой типа, отрывок до двух строк, значок
 * продукта и время, точка «не прочитано». Вся строка — одна кнопка: чипы в
 * отрывке — не ссылки. Тексты, адрес и щелчок — у потребителя (хоста):
 * кит в API не ходит.
 */

const typeClass: Record<NotificationRowTaskType, string> = {
  epic: notificationRowClassNames.typeEpic,
  story: notificationRowClassNames.typeStory,
  task: notificationRowClassNames.typeTask,
  bug: notificationRowClassNames.typeBug,
  subtask: notificationRowClassNames.typeSubtask,
};

export const resolveNotificationRowView = ({
  unread = false,
  type,
  richQuote = false,
  className,
}: NotificationRowViewInput): NotificationRowView => ({
  className: [
    notificationRowClassNames.root,
    unread ? notificationRowClassNames.unread : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  typeClassName: type
    ? `${notificationRowClassNames.type} ${typeClass[type]}`
    : notificationRowClassNames.type,
  quoteClassName: richQuote
    ? `${notificationRowClassNames.quote} ${notificationRowClassNames.quoteRich}`
    : notificationRowClassNames.quote,
});

/**
 * Начало строки: есть актёр — его плашка; нет актёра, но продукт известен —
 * «Система» со значком продукта; не известно ни то, ни другое — незнакомый
 * продукт (ADR-065, р. 10): колокольчик.
 */
export const resolveNotificationRowLead = ({
  hasAvatar,
  hasProductIcon,
}: NotificationRowLeadInput): NotificationRowLead => {
  if (hasAvatar) {
    return 'avatar';
  }
  return hasProductIcon ? 'system' : 'unknown';
};
