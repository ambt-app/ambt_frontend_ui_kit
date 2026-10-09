import { type FC, type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef } from 'react';
import {
  canSaveComment,
  commentClassNames,
  isCommentLinkHref,
  resolveCommentLabel,
  resolveCommentView,
} from '../../core';
import { Avatar } from '../Avatar';
import { Button } from '../Button';
import { Textarea } from '../Textarea';
import type { CommentLinkProps, CommentMentionProps, CommentProps } from './model/types';

/**
 * Комментарий ленты и его правка на месте (K-16). Логика — в ядре
 * (`core/Comment`), здесь — разметка.
 *
 * `<article>` с доступным именем «кто, когда» (точным временем). Действия —
 * кнопки-ссылки кита. Правка: поле получает фокус с кареткой в конце текста,
 * Esc отменяет и дальше не идёт — шторка вокруг ленты его не видит.
 */
export const Comment: FC<CommentProps> = ({
  author,
  initials,
  former = false,
  time,
  timeTitle,
  edited = false,
  editedLabel = 'edited',
  highlighted = false,
  onEdit,
  editLabel = 'Edit',
  onDelete,
  deleteLabel = 'Delete',
  editing = false,
  draft = '',
  onDraftChange,
  onSave,
  onCancel,
  saving = false,
  editError,
  saveLabel = 'Save',
  cancelLabel = 'Cancel',
  editHint = 'Esc — cancel',
  editFieldLabel = 'Edit comment',
  className,
  children,
  ...rest
}) => {
  const view = resolveCommentView({
    highlighted,
    former,
    editing,
    edited,
    canEdit: onEdit !== undefined,
    canDelete: onDelete !== undefined,
    className,
  });
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const editHintId = useId();
  /** Положение правки на прошлом коммите — по нему виден её конец. */
  const wasEditingRef = useRef(editing);

  // Правка началась — фокус в поле, каретка в конце текста.
  useEffect(() => {
    const field = fieldRef.current;
    if (!editing || !field) {
      return;
    }
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, [editing]);

  // Правка кончилась (Esc, «Отмена», «Сохранить») — поле ушло из документа
  // вместе с фокусом, и он упал в `body`: следующий Tab начинался бы с начала
  // страницы, за пределами шторки. Возвращаем его на «Изменить», откуда в
  // правку вошли. Фокус, который потребитель увёл сам, не трогаем.
  useLayoutEffect(() => {
    const wasEditing = wasEditingRef.current;
    wasEditingRef.current = editing;
    if (!wasEditing || editing) {
      return;
    }
    const active = document.activeElement;
    if (active !== null && active !== document.body) {
      return;
    }
    articleRef.current?.querySelector<HTMLElement>('[data-comment-edit]')?.focus();
  }, [editing]);

  const onFieldKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      onCancel?.();
    }
  };

  return (
    <article
      {...rest}
      ref={articleRef}
      className={view.rootClassName}
      aria-label={resolveCommentLabel({ author, time, timeTitle })}
    >
      <Avatar size={28} className={view.avatarClassName} aria-hidden="true">
        {initials}
      </Avatar>
      <div className={view.mainClassName}>
        <div className={view.headerClassName}>
          <span className={view.authorClassName}>{author}</span>
          <span className={view.timeClassName} title={timeTitle}>
            {time}
          </span>
          {view.showEdited ? <span className={view.editedClassName}>· {editedLabel}</span> : null}
          {view.showActions ? (
            <span className={view.actionsClassName}>
              {view.showEdit ? (
                <Button variant="link" tone="muted" data-comment-edit="" onClick={onEdit}>
                  {editLabel}
                </Button>
              ) : null}
              {view.showDelete ? (
                <Button variant="link" tone="danger" onClick={onDelete}>
                  {deleteLabel}
                </Button>
              ) : null}
            </span>
          ) : null}
        </div>
        {view.showEditor ? (
          <div className={view.editClassName}>
            <Textarea
              ref={fieldRef}
              aria-label={editFieldLabel}
              // Способ отменить — в описании поля: скринридер прочтёт его, войдя в правку.
              aria-describedby={editHintId}
              autoGrow
              rows={2}
              value={draft}
              error={editError}
              onChange={(event) => onDraftChange?.(event.target.value)}
              onKeyDown={onFieldKeyDown}
            />
            <div className={view.editFooterClassName}>
              <span id={editHintId} className={view.editHintClassName}>
                {editHint}
              </span>
              <Button variant="secondary" onClick={onCancel}>
                {cancelLabel}
              </Button>
              <Button
                variant="primary"
                disabled={!canSaveComment(draft)}
                loading={saving}
                onClick={onSave}
              >
                {saveLabel}
              </Button>
            </div>
          </div>
        ) : (
          <div className={view.bodyClassName}>{children}</div>
        )}
      </div>
    </article>
  );
};

/** Упоминание в тексте комментария: «@К. Кузнецова» акцентом. */
export const CommentMention: FC<CommentMentionProps> = ({ className, children, ...rest }) => (
  <span {...rest} className={[commentClassNames.mention, className].filter(Boolean).join(' ')}>
    {children}
  </span>
);

/**
 * Ссылка в тексте комментария: только `http(s)`, в новой вкладке без доступа к
 * открывшему окну (ADR-064). Другая схема — просто текст.
 */
export const CommentLink: FC<CommentLinkProps> = ({ href, className, children, ...rest }) => {
  if (!isCommentLinkHref(href)) {
    return <>{children ?? href}</>;
  }
  return (
    <a
      {...rest}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={[commentClassNames.link, className].filter(Boolean).join(' ')}
    >
      {children ?? href}
    </a>
  );
};
