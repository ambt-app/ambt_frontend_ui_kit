import {
  FileArchiveIcon,
  FileDocIcon,
  FileImageIcon,
  FileOtherIcon,
  FilePdfIcon,
  FileSheetIcon,
} from '@ambt-app/icons/react';
import type { FC } from 'react';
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
import type { AttachmentRowProps } from './model/types';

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

/**
 * Строка вложения (K-22). Логика — в ядре (`core/AttachmentRow`), здесь —
 * разметка. Корень — `<li>`: строки стоят в списке потребителя.
 *
 * Имя режется посередине — начало многоточием, хвост с расширением виден;
 * видимые части скрыты от скринридера, он читает имя целиком.
 */
export const AttachmentRow: FC<AttachmentRowProps> = ({
  name,
  kind,
  mime,
  status = 'ready',
  meta,
  action,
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
  const view = resolveAttachmentRowView({ status, className });
  const Icon = KIND_ICONS[kind ?? resolveAttachmentKind({ name, mime })];
  const { head, tail } = splitAttachmentName(name);
  const percent = clampProgress(progress);

  return (
    <li {...rest} className={view.rootClassName}>
      <Icon className={view.iconClassName} aria-hidden />
      <span className={view.bodyClassName}>
        <span className={view.nameClassName}>
          <span className={view.headClassName} aria-hidden="true">
            {head}
          </span>
          <span className={view.tailClassName} aria-hidden="true">
            {tail}
          </span>
          <span className={view.fullNameClassName}>{name}</span>
        </span>
        {view.showMeta && meta ? <span className={view.metaClassName}>{meta}</span> : null}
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
        {view.showMeta && action ? (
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
        {view.showMeta && onDelete ? (
          <Button variant="link" tone="danger" aria-label={deleteAriaLabel} onClick={onDelete}>
            {deleteLabel}
          </Button>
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
        {!view.showMeta && onCancel ? (
          <Button variant="link" tone="muted" aria-label={cancelAriaLabel} onClick={onCancel}>
            {cancelLabel}
          </Button>
        ) : null}
      </span>
    </li>
  );
};
