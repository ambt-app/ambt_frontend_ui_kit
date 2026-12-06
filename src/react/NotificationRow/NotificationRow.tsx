import {
  BellIcon,
  LockIcon,
  TypeBugIcon,
  TypeEpicIcon,
  TypeStoryIcon,
  TypeSubtaskIcon,
  TypeTaskIcon,
} from '@ambt-app/icons/react';
import type { FC } from 'react';
import {
  type NotificationRowTaskType,
  notificationRowClassNames,
  resolveNotificationRowLead,
  resolveNotificationRowView,
} from '../../core';
import { Avatar } from '../Avatar';
import type { NotificationRowProps } from './model/types';

/**
 * Пауза доступного имени. Пробелы между узлами строки — текстом `{' '}`: во
 * flex-контейнере пробельный текст не рисуется, а в имени кнопки разделяет
 * части («комментарии Задача DEV-14», а не «комментарииЗадачаDEV-14»).
 */
const Pause: FC<{ mark?: string }> = ({ mark = '.' }) => (
  <span className={notificationRowClassNames.pause}>{mark}</span>
);

/**
 * Строка без доступа (`masked`) называется только своим видимым текстом: своё
 * имя или описание потребителя могли бы вынести ключ, автора или отрывок.
 */
const withoutOwnName = <T extends Record<string, unknown>>(props: T): T => {
  const {
    'aria-label': _label,
    'aria-labelledby': _labelledBy,
    'aria-describedby': _describedBy,
    'aria-description': _description,
    ...safe
  } = props;
  return safe as T;
};

const TYPE_ICONS: Record<NotificationRowTaskType, typeof TypeTaskIcon> = {
  epic: TypeEpicIcon,
  story: TypeStoryIcon,
  task: TypeTaskIcon,
  bug: TypeBugIcon,
  subtask: TypeSubtaskIcon,
};

/**
 * Строка уведомления (K-15; `NotifPanel`, NF-11.1…11.19). Логика — в ядре
 * (`core/NotificationRow`), здесь — разметка.
 *
 * Вся строка — одна кнопка (`<button>`): внутри только фразовые узлы (`span`),
 * чипы отрывка — не ссылки. Плашки слева скрыты от скринридера — актёр назван
 * в первой строке; иконка типа, значок продукта и точка — картинки с именами.
 */
export const NotificationRow: FC<NotificationRowProps> = ({
  who,
  event,
  avatar,
  product,
  task,
  quote,
  time,
  dateTime,
  unread = false,
  unreadLabel = 'Unread',
  masked = false,
  className,
  ...rest
}) => {
  const hasQuote = quote !== undefined && quote !== null && quote !== '' && quote !== false;
  const view = resolveNotificationRowView({
    unread,
    type: task?.type,
    richQuote: !masked && hasQuote && typeof quote !== 'string' && typeof quote !== 'number',
    className: masked
      ? [notificationRowClassNames.masked, className].filter(Boolean).join(' ')
      : className,
  });
  const lead = resolveNotificationRowLead({
    hasAvatar: Boolean(avatar),
    hasProductIcon: Boolean(product),
  });
  const TypeIcon = task?.type ? TYPE_ICONS[task.type] : null;

  return (
    <button {...(masked ? withoutOwnName(rest) : rest)} type="button" className={view.className}>
      {masked ? (
        <span className={notificationRowClassNames.lock} aria-hidden="true">
          <LockIcon />
        </span>
      ) : lead === 'avatar' && avatar ? (
        <Avatar
          size={32}
          tone={avatar.former ? 'former' : 'primary'}
          src={avatar.src}
          aria-hidden="true"
        >
          {avatar.former ? undefined : avatar.initials}
        </Avatar>
      ) : (
        <span className={notificationRowClassNames.system} aria-hidden="true">
          {lead === 'system' && product ? product.icon : <BellIcon />}
        </span>
      )}
      <span className={notificationRowClassNames.body}>
        <span className={notificationRowClassNames.title}>
          {who && !masked ? (
            <>
              {who} · {event}
            </>
          ) : (
            event
          )}
          <Pause />
        </span>{' '}
        {task && !masked ? (
          <span className={notificationRowClassNames.task}>
            {TypeIcon ? (
              <span
                className={view.typeClassName}
                {...(task.typeLabel
                  ? { role: 'img', 'aria-label': task.typeLabel }
                  : { 'aria-hidden': true })}
              >
                <TypeIcon aria-hidden="true" />
              </span>
            ) : null}{' '}
            <span className={notificationRowClassNames.key}>{task.taskKey}</span>
            {task.title ? (
              <>
                {' '}
                <Pause mark="·" />{' '}
                <span className={notificationRowClassNames.taskTitle}>{task.title}</span>
              </>
            ) : null}
            <Pause />
          </span>
        ) : null}{' '}
        {hasQuote && !masked ? (
          <span className={view.quoteClassName}>
            {quote}
            <Pause />
          </span>
        ) : null}
      </span>{' '}
      <span className={notificationRowClassNames.meta}>
        <span className={notificationRowClassNames.when}>
          {product ? (
            <span
              className={notificationRowClassNames.product}
              role="img"
              aria-label={product.label}
            >
              {product.icon}
            </span>
          ) : null}{' '}
          {dateTime ? (
            <time className={notificationRowClassNames.time} dateTime={dateTime}>
              {time}
            </time>
          ) : (
            <span className={notificationRowClassNames.time}>{time}</span>
          )}
          {unread ? <Pause /> : null}
        </span>{' '}
        {unread ? (
          <span className={notificationRowClassNames.dot} role="img" aria-label={unreadLabel} />
        ) : null}
      </span>
    </button>
  );
};
