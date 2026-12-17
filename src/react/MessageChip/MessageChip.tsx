import { ChatIcon, DeletedIcon, LockIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { resolveMessageChipNote, resolveMessageChipView } from '../../core';
import { withoutHandlers } from '../shared/withoutHandlers';
import type { MessageChipProps } from './model/types';

const ICONS = { chat: ChatIcon, lock: LockIcon, deleted: DeletedIcon } as const;

/**
 * Чип сообщения чата (K-63; ADR-099, решение 7). Логика — в ядре
 * (`core/MessageChip`), здесь — разметка.
 *
 * С `href` — ссылка с именем «Открыть сообщение: автор: текст · беседа» (имя
 * строит потребитель — `aria-label`; без него читается видимый текст). «Недоступно»
 * и «нет гранта» — текст «Сообщение · …» без ссылки; «удалено» — ссылка остаётся.
 */
export const MessageChip: FC<MessageChipProps> = ({
  author,
  text,
  note,
  unavailable,
  messageLabel = 'Message',
  deletedLabel = 'deleted',
  notFoundLabel = 'unavailable',
  className,
  href,
  target,
  rel,
  ...rest
}) => {
  const view = resolveMessageChipView({ unavailable, className });
  const Icon = ICONS[view.icon];
  const tail = resolveMessageChipNote({
    note,
    unavailable,
    labels: { deleted: deletedLabel, notFound: notFoundLabel },
  });
  const body = (
    <>
      <span className={view.iconClassName} aria-hidden="true">
        <Icon width={13} height={13} />
      </span>
      {view.showExcerpt && author ? <span className={view.authorClassName}>{author}:</span> : null}
      <span className={view.textClassName}>{view.showExcerpt ? text : messageLabel}</span>
      {tail ? <span className={view.noteClassName}>· {tail}</span> : null}
    </>
  );
  // Без ссылки — обычный текст: имя у безролевого узла не допускается,
  // скринридер читает видимый текст целиком.
  if (!href || !view.interactive) {
    const { 'aria-label': _label, ...plain } = rest;
    // Недоступное сообщение — не ссылка и не кнопка: обработчики снимаются.
    const attrs = view.interactive ? plain : withoutHandlers(plain);
    return (
      <span {...attrs} className={view.rootClassName}>
        {body}
      </span>
    );
  }
  return (
    <a {...rest} href={href} target={target} rel={rel} className={view.rootClassName}>
      {body}
    </a>
  );
};
