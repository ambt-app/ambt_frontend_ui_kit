import { LockIcon, PageIcon, TrashIcon } from '@ambt-app/icons/react';
import type { FC } from 'react';
import { resolveWikiPageChipLabel, resolveWikiPageChipView } from '../../core';
import type { WikiPageChipProps } from './model/types';

const ICONS = { page: PageIcon, lock: LockIcon, trash: TrashIcon } as const;

/**
 * Чип страницы вики в тексте задачи (ADR-074, решение 6). Логика — в ядре
 * (`core/WikiPageChip`), здесь — разметка.
 *
 * С `href` — ссылка; её доступное имя — «название · пространство» целиком,
 * даже когда название на экране обрезано, а у недоступной страницы — только
 * подпись состояния. Без `href` — текст. Пока грузится — `aria-busy`.
 */
export const WikiPageChip: FC<WikiPageChipProps> = ({
  title,
  space,
  unavailable,
  trashed,
  loading,
  noAccessLabel = 'No access',
  deletedLabel = 'Deleted',
  trashedLabel = 'In trash',
  loadingLabel = 'Loading',
  className,
  href,
  target,
  rel,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const view = resolveWikiPageChipView({
    unavailable,
    trashed,
    loading,
    hasSpace: Boolean(space),
    className,
  });
  const Icon = ICONS[view.icon];
  const stateLabel = !view.showState
    ? undefined
    : unavailable === 'noAccess'
      ? noAccessLabel
      : unavailable === 'deleted'
        ? deletedLabel
        : trashedLabel;
  const body = (
    <>
      <span className={view.iconClassName} aria-hidden="true">
        <Icon width={14} height={14} />
      </span>
      {view.showPlaceholder ? (
        <span className={view.placeholderClassName} aria-hidden="true" />
      ) : null}
      {view.showTitle ? <span className={view.titleClassName}>{title}</span> : null}
      {view.showSpace ? <span className={view.spaceClassName}>{space}</span> : null}
      {view.showState ? <span className={view.stateClassName}>{stateLabel}</span> : null}
    </>
  );
  const busy = view.showPlaceholder || undefined;
  // Без ссылки — обычный текст: имя у безролевого узла не допускается, скринридер
  // читает видимый текст целиком.
  if (!href) {
    return (
      <span {...rest} className={view.rootClassName} aria-busy={busy}>
        {body}
      </span>
    );
  }
  const label =
    ariaLabel ??
    (view.showPlaceholder
      ? loadingLabel
      : resolveWikiPageChipLabel({
          title: view.showTitle ? title : undefined,
          space: view.showSpace ? space : undefined,
          stateLabel,
          unavailable,
        }));
  return (
    <a
      {...rest}
      href={href}
      target={target}
      rel={rel}
      className={view.rootClassName}
      aria-busy={busy}
      aria-label={label || undefined}
    >
      {body}
    </a>
  );
};
