import { LockIcon, PageIcon, TrashIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { resolveWikiPageChipLabel, resolveWikiPageChipView } from '../../core';
import type { WikiPageChipProps } from './model/types';

const ICONS = { page: PageIcon, lock: LockIcon, trash: TrashIcon } as const;

/**
 * Чип страницы вики в тексте задачи (AMBT-171). Логика — в ядре
 * (`core/WikiPageChip`), здесь — разметка.
 *
 * С `href` — ссылка; её доступное имя — «название · пространство» целиком,
 * даже когда название на экране обрезано, а у недоступной страницы — только
 * подпись состояния. Без `href` — текст.
 */
export const WikiPageChip: FC<WikiPageChipProps> = ({
  title,
  space,
  unavailable,
  unavailableLabel,
  className,
  href,
  target,
  rel,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const view = resolveWikiPageChipView({ unavailable, hasSpace: Boolean(space), className });
  const Icon = ICONS[view.icon];
  const body = (
    <>
      <span className={view.iconClassName} aria-hidden="true">
        <Icon width={14} height={14} />
      </span>
      {view.showTitle ? <span className={view.titleClassName}>{title}</span> : null}
      {view.showSpace ? <span className={view.spaceClassName}>{space}</span> : null}
      {view.showState ? <span className={view.stateClassName}>{unavailableLabel}</span> : null}
    </>
  );
  // Без ссылки — обычный текст: имя у безролевого узла не допускается, скринридер
  // читает видимый текст целиком.
  if (!href) {
    return (
      <span {...rest} className={view.rootClassName}>
        {body}
      </span>
    );
  }
  const label =
    ariaLabel ?? resolveWikiPageChipLabel({ title, space, unavailable, unavailableLabel });
  return (
    <a
      {...rest}
      href={href}
      target={target}
      rel={rel}
      className={view.rootClassName}
      aria-label={label || undefined}
    >
      {body}
    </a>
  );
};
