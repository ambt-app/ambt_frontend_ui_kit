import {
  FileArchiveIcon,
  FileDocIcon,
  FileImageIcon,
  FileOtherIcon,
  FilePdfIcon,
  FileSheetIcon,
  MoreIcon,
} from '@ambt-app/icons/react';
import type { FC, ReactNode } from 'react';
import {
  type AttachmentKind,
  clampProgress,
  resolveAttachmentKind,
  resolveAttachmentRowView,
  resolveButtonView,
  splitAttachmentName,
} from '../../core';
import { Button } from '../Button';
import { ProgressBar } from '../ProgressBar';
import { useSheetPresentation } from '../shared/useSheetPresentation';
import type { AttachmentNameAction, AttachmentOrigin, AttachmentRowProps } from './model/types';

const KIND_ICONS: Record<AttachmentKind, typeof FileOtherIcon> = {
  pdf: FilePdfIcon,
  image: FileImageIcon,
  doc: FileDocIcon,
  sheet: FileSheetIcon,
  archive: FileArchiveIcon,
  other: FileOtherIcon,
};

/** «Открыть» и «Скачать» — ссылка-капс кита акцентом (`Button` link). */
const linkClassName = resolveButtonView({ variant: 'link', tone: 'accent' }).className;

/** Ссылка или кнопка — по наличию адреса. */
const Act: FC<{
  action: AttachmentNameAction | AttachmentOrigin;
  className: string;
  ariaLabel?: string;
  children: ReactNode;
}> = ({ action, className, ariaLabel, children }) =>
  action.href ? (
    <a
      className={className}
      href={action.href}
      target={'target' in action ? action.target : undefined}
      rel={'rel' in action ? action.rel : undefined}
      download={'download' in action ? action.download : undefined}
      aria-label={ariaLabel}
      onClick={action.onClick}
    >
      {children}
    </a>
  ) : (
    <button type="button" className={className} aria-label={ariaLabel} onClick={action.onClick}>
      {children}
    </button>
  );

/**
 * Строка вложения (K-22; NF-30.1…30.10). Логика — в ядре (`core/AttachmentRow`),
 * здесь — разметка. Корень — `<li>`: строки стоят в списке потребителя.
 *
 * Имя режется посередине — начало многоточием, хвост с расширением виден;
 * видимые части скрыты от скринридера, он читает имя целиком. С `nameAction`
 * имя — само действие (ссылка с именем по действию), справа — «…» (`onMore`);
 * на 375 имя и мета — одна ссылка, две мелкие цели друг над другом не ставятся.
 */
export const AttachmentRow: FC<AttachmentRowProps> = ({
  name,
  kind,
  mime,
  status = 'ready',
  density = 'default',
  presentation = 'panel',
  meta,
  action,
  nameAction,
  origin,
  onMore,
  moreLabel = 'More actions',
  moreExpanded,
  onRemove,
  removeLabel = 'Remove',
  removeAriaLabel,
  onDelete,
  deleteLabel = 'Delete',
  deleteAriaLabel,
  progress = 0,
  progressText,
  progressLabel,
  errorText = 'Upload failed',
  onRetry,
  retryLabel = 'Retry',
  retryAriaLabel,
  onCancel,
  cancelLabel = 'Cancel',
  cancelAriaLabel,
  className,
  ...rest
}) => {
  const sheet = useSheetPresentation(presentation) === 'sheet';
  const view = resolveAttachmentRowView({ status, density, sheet, className });
  const Icon = KIND_ICONS[kind ?? resolveAttachmentKind({ name, mime })];
  const { head, tail } = splitAttachmentName(name);
  // В очереди полоса пустая (NF-30.3): прогресс потребителя не показывается.
  const percent = status === 'queued' ? 0 : clampProgress(progress);
  const ready = view.showMeta;

  const nameParts = (
    <span className={view.nameClassName}>
      <span className={view.headClassName} aria-hidden="true">
        {head}
      </span>
      <span className={view.tailClassName} aria-hidden="true">
        {tail}
      </span>
      {ready && nameAction ? null : <span className={view.fullNameClassName}>{name}</span>}
    </span>
  );

  const metaLine = (withOriginLink: boolean): ReactNode =>
    meta || origin ? (
      <span className={view.metaClassName}>
        {meta ? <span>{meta}</span> : null}
        {meta && origin ? <span aria-hidden="true"> · </span> : null}
        {origin ? (
          withOriginLink ? (
            <Act action={origin} className={view.originClassName} ariaLabel={origin.ariaLabel}>
              {origin.label}
            </Act>
          ) : (
            <span>{origin.label}</span>
          )
        ) : null}
      </span>
    ) : null;

  let body: ReactNode;
  if (ready && nameAction && sheet) {
    // 375: имя и мета — одна цель не ниже 44; «из комментария» — текстом.
    const label = [nameAction.ariaLabel, meta, origin?.label].filter(Boolean).join(' · ');
    body = (
      <Act action={nameAction} className={view.nameLinkClassName} ariaLabel={label}>
        {nameParts}
        {metaLine(false)}
      </Act>
    );
  } else if (ready && nameAction) {
    body = (
      <>
        <Act
          action={nameAction}
          className={view.nameLinkClassName}
          ariaLabel={nameAction.ariaLabel}
        >
          {nameParts}
        </Act>
        {metaLine(true)}
      </>
    );
  } else {
    body = (
      <>
        {nameParts}
        {ready ? metaLine(true) : null}
      </>
    );
  }

  return (
    <li
      {...rest}
      className={nameAction ? `${view.rootClassName} ${view.namedClassName}` : view.rootClassName}
    >
      <Icon className={view.iconClassName} aria-hidden />
      <span className={view.bodyClassName}>
        {body}
        {view.showProgress ? (
          <span className={view.progressClassName}>
            <ProgressBar value={percent} aria-label={progressLabel ?? name} />
            <span className={view.progressTextClassName}>{progressText ?? `${percent} %`}</span>
          </span>
        ) : null}
        {view.showError ? (
          <span className={view.errorClassName} role="alert">
            {errorText}
          </span>
        ) : null}
      </span>
      <span className={view.actionsClassName}>
        {ready && action ? (
          action.href ? (
            <a
              className={linkClassName}
              href={action.href}
              target={action.target}
              rel={action.rel}
              download={action.download}
              aria-label={action.ariaLabel}
              onClick={action.onClick}
            >
              {action.label}
            </a>
          ) : (
            <Button
              variant="link"
              tone="accent"
              aria-label={action.ariaLabel}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          )
        ) : null}
        {ready && onDelete ? (
          <Button variant="link" tone="danger" aria-label={deleteAriaLabel} onClick={onDelete}>
            {deleteLabel}
          </Button>
        ) : null}
        {ready && onRemove ? (
          <Button variant="link" tone="muted" aria-label={removeAriaLabel} onClick={onRemove}>
            {removeLabel}
          </Button>
        ) : null}
        {ready && onMore ? (
          <button
            type="button"
            className={view.moreClassName}
            aria-label={moreLabel}
            aria-haspopup="menu"
            aria-expanded={moreExpanded ?? false}
            onClick={(event) => onMore(event.currentTarget)}
          >
            <MoreIcon aria-hidden />
          </button>
        ) : null}
        {view.showError && onRetry ? (
          <Button
            size="small"
            variant="secondary"
            tone="default"
            aria-label={retryAriaLabel}
            onClick={onRetry}
          >
            {retryLabel}
          </Button>
        ) : null}
        {!ready && onCancel ? (
          <Button variant="link" tone="muted" aria-label={cancelAriaLabel} onClick={onCancel}>
            {cancelLabel}
          </Button>
        ) : null}
      </span>
    </li>
  );
};
