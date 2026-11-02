import {
  LockIcon,
  TrashIcon,
  TypeBugIcon,
  TypeEpicIcon,
  TypeStoryIcon,
  TypeSubtaskIcon,
  TypeTaskIcon,
} from '@ambt-app/icons/react';
import type { FC } from 'react';
import { resolveTaskChipLabel, resolveTaskChipView, type TaskChipType } from '../../core';
import type { TaskChipProps } from './model/types';

const TYPE_ICONS: Record<TaskChipType, typeof TypeTaskIcon> = {
  epic: TypeEpicIcon,
  story: TypeStoryIcon,
  task: TypeTaskIcon,
  bug: TypeBugIcon,
  subtask: TypeSubtaskIcon,
};

/**
 * Чип задачи трекера в тексте страницы (K-25). Логика — в ядре
 * (`core/TaskChip`), здесь — разметка.
 *
 * С `href` — ссылка (откроется задача; `target` и `rel` задаёт потребитель),
 * её доступное имя — «ключ · название · статус» целиком, даже когда название
 * на экране обрезано. Без `href` — текст.
 *
 * `unavailable` (AMBT-171) — «Нет доступа» или «Удалено»: ключ, замок или
 * корзина и подпись `noAccessLabel` / `deletedLabel`; название, тип и статус
 * не рисуются.
 */
export const TaskChip: FC<TaskChipProps> = ({
  taskKey,
  title,
  status,
  statusTone,
  type,
  archived,
  unavailable,
  noAccessLabel = 'No access',
  deletedLabel = 'Deleted',
  className,
  href,
  target,
  rel,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const view = resolveTaskChipView({
    type,
    statusTone,
    archived,
    unavailable,
    hasTitle: Boolean(title),
    hasStatus: Boolean(status),
    className,
  });
  const TypeIcon = type ? TYPE_ICONS[type] : null;
  const stateLabel =
    unavailable === 'noAccess'
      ? noAccessLabel
      : unavailable === 'deleted'
        ? deletedLabel
        : undefined;
  const StateIcon =
    view.stateIcon === 'lock' ? LockIcon : view.stateIcon === 'trash' ? TrashIcon : null;
  const body = (
    <>
      {view.showType && TypeIcon ? (
        <span className={view.typeClassName} aria-hidden="true">
          <TypeIcon width={14} height={14} />
        </span>
      ) : null}
      {StateIcon ? (
        <span className={view.typeClassName} aria-hidden="true">
          <StateIcon width={14} height={14} />
        </span>
      ) : null}
      <span className={view.keyClassName}>{taskKey}</span>
      {view.showTitle ? <span className={view.titleClassName}>{title}</span> : null}
      {view.showStatus ? (
        <span className={view.statusClassName}>
          {view.showDot ? <span className={view.dotClassName} aria-hidden="true" /> : null}
          {status}
        </span>
      ) : null}
      {view.showState ? <span className={view.stateClassName}>{stateLabel}</span> : null}
    </>
  );
  // Без ссылки — обычный текст: обрезка названия только визуальная, скринридер
  // читает его целиком, а имя у безролевого узла не допускается — `aria-label`
  // здесь не ставится. Остальные атрибуты и обработчики — на корень.
  if (!href) {
    return (
      <span {...rest} className={view.rootClassName}>
        {body}
      </span>
    );
  }
  const label =
    ariaLabel ?? resolveTaskChipLabel({ taskKey, title, status, unavailable, stateLabel });
  return (
    <a
      {...rest}
      href={href}
      target={target}
      rel={rel}
      className={view.rootClassName}
      aria-label={label}
    >
      {body}
    </a>
  );
};
