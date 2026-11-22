import { DeletedIcon, LockIcon, PageIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { resolveWikiPageChipNote, resolveWikiPageChipView } from '../../core';
import { withoutHandlers } from '../shared/withoutHandlers';
import type { WikiPageChipProps } from './model/types';

const ICONS = { page: PageIcon, lock: LockIcon, deleted: DeletedIcon } as const;

/**
 * Чип страницы вики в тексте задачи (K-38, PageChip). Логика — в ядре
 * (`core/WikiPageChip`), здесь — разметка.
 *
 * С `href` — ссылка с именем «Открыть страницу: название · пространство»
 * (имя строит потребитель — `aria-label`; без него читается видимый текст).
 * «Нет доступа» и «удалена» — текст «Страница N · …» без ссылки.
 */
export const WikiPageChip: FC<WikiPageChipProps> = ({
  size,
  number,
  title,
  space,
  unavailable,
  trashed,
  archived,
  pageLabel = 'Page',
  noAccessLabel = 'no access',
  deletedLabel = 'deleted',
  trashedLabel = 'in trash',
  archivedLabel = 'archived',
  className,
  href,
  target,
  rel,
  ...rest
}) => {
  const view = resolveWikiPageChipView({ size, unavailable, trashed, archived, className });
  const Icon = ICONS[view.icon];
  const note = resolveWikiPageChipNote({
    space,
    unavailable,
    trashed,
    archived,
    labels: {
      noAccess: noAccessLabel,
      deleted: deletedLabel,
      trashed: trashedLabel,
      archived: archivedLabel,
    },
  });
  const name = view.showNumber ? [pageLabel, number].filter(Boolean).join(' ') : title;
  const body = (
    <>
      <span className={view.iconClassName} aria-hidden="true">
        <Icon width={13} height={13} />
      </span>
      <span className={view.titleClassName}>{name}</span>
      {note ? <span className={view.noteClassName}>· {note}</span> : null}
    </>
  );
  // Без ссылки — обычный текст: имя у безролевого узла не допускается,
  // скринридер читает видимый текст целиком.
  if (!href || !view.interactive) {
    const { 'aria-label': _label, ...plain } = rest;
    // Недоступная страница — не ссылка и не кнопка: обработчики снимаются.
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
