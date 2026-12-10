import { DeletedIcon } from '@ambt-app/icons/react';
import {
  type FC,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEventHandler,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
} from 'react';
import {
  canSaveComment,
  commentClassNames,
  isCommentLinkHref,
  isPlainBreadcrumbClick,
  resolveCommentLabel,
  resolveCommentView,
  SHEET_MEDIA_QUERY,
} from '../../core';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { useMediaQueryMatch } from '../shared/useMediaQueryMatch';
import { Textarea } from '../Textarea';
import type { CommentLinkProps, CommentMentionProps, CommentProps } from './model/types';

/**
 * Комментарий ленты и его правка на месте (K-16). Логика — в ядре
 * (`core/Comment`), здесь — разметка.
 *
 * `<article>` с доступным именем «кто, когда» (точным временем). Действия —
 * кнопки-ссылки кита. Правка: поле получает фокус с кареткой в конце текста,
 * Esc отменяет и дальше не идёт — шторка вокруг ленты его не видит.
 *
 * Ответы (ADR-082, NF-21): «Ответить» в действиях, ветка `replies` и поле ответа
 * `replyField` — после `<article>` корня, «Показать ещё N ответов» — под его
 * текстом; заглушка `deleted` — строка «Комментарий удалён». Реакции (ADR-083,
 * NF-22) — слот `reactions` под текстом или к действиям (`reactionsInActions`).
 */
export const Comment: FC<CommentProps> = ({
  author,
  authorBadge,
  authorBadgeLabel,
  initials,
  avatarSrc,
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
  editFieldRef,
  editMaxRows,
  saveLabel = 'Save',
  cancelLabel = 'Cancel',
  editHint = 'Esc — cancel',
  editFieldLabel = 'Edit comment',
  onReply,
  replyLabel = 'Reply',
  reply = false,
  replyPrefix = 'Reply',
  replies,
  replyField,
  onShowMoreReplies,
  moreRepliesLabel,
  moreRepliesLoading = false,
  deleted = false,
  deletedLabel = 'Comment deleted',
  reactions,
  reactionsInActions = false,
  layout = 'auto',
  className,
  children,
  ...rest
}) => {
  // Ширину окна слушает только `auto`: заданной раскладке она не нужна.
  const narrowMedia = useMediaQueryMatch(SHEET_MEDIA_QUERY, layout === 'auto');
  const view = resolveCommentView({
    highlighted,
    former,
    editing,
    edited,
    canEdit: onEdit !== undefined,
    canDelete: onDelete !== undefined,
    canReply: onReply !== undefined,
    reply,
    deleted,
    narrow: layout === 'narrow' || (layout === 'auto' && narrowMedia),
    hasReactions: reactions !== undefined && reactions !== null && reactions !== false,
    reactionsInActions,
    className,
  });
  const fieldRef = useRef<HTMLTextAreaElement | null>(null);
  // Своя ссылка на поле — фокусу в начале правки, ссылка потребителя — ему же.
  const setField = useCallback(
    (node: HTMLTextAreaElement | null) => {
      fieldRef.current = node;
      assignRef(editFieldRef, node);
    },
    [editFieldRef],
  );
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

  // Сохранение пошло — «Сохранить» гаснет нативным `disabled`. Chrome фокусирует
  // кнопку на нажатии, и фокус с погасшей кнопки падает в `body`: Esc дошёл бы до
  // шторки и закрыл её вместе с правкой, в том числе после неудачного запроса.
  // Возвращаем фокус в поле — оно ещё на месте, и Esc снова отменяет правку.
  // Погасшая кнопка ловится и до того, как браузер уведёт с неё фокус.
  useLayoutEffect(() => {
    if (!editing || !saving) {
      return;
    }
    const active = document.activeElement;
    const lost =
      active === null ||
      active === document.body ||
      (active instanceof HTMLButtonElement &&
        active.disabled &&
        articleRef.current?.contains(active) === true);
    if (lost) {
      fieldRef.current?.focus();
    }
  }, [editing, saving]);

  const onFieldKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      onCancel?.();
    }
  };

  const moreRepliesButton =
    onShowMoreReplies && moreRepliesLabel ? (
      <Button
        variant="link"
        tone="accent"
        className={commentClassNames.moreReplies}
        loading={moreRepliesLoading}
        onClick={onShowMoreReplies}
      >
        {moreRepliesLabel}
      </Button>
    ) : null;

  const hasReplies = replies !== undefined && replies !== null && replies !== false;
  const hasReplyField = replyField !== undefined && replyField !== null && replyField !== false;
  const thread =
    hasReplies || hasReplyField ? (
      <>
        {hasReplies ? <div className={commentClassNames.replies}>{replies}</div> : null}
        {hasReplyField ? <div className={commentClassNames.replyField}>{replyField}</div> : null}
      </>
    ) : null;

  const actionButtons = (
    <>
      {view.showReply ? (
        <Button variant="link" tone="muted" onClick={onReply}>
          {replyLabel}
        </Button>
      ) : null}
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
    </>
  );

  if (deleted) {
    // Заглушка: ни автора, ни времени, ни действий; под ней — ветка (NF-21.10).
    return (
      <div className={commentClassNames.thread}>
        <article
          {...rest}
          ref={articleRef}
          className={view.rootClassName}
          aria-label={deletedLabel}
        >
          <span className={commentClassNames.ghost} aria-hidden="true">
            <DeletedIcon />
          </span>
          <div className={view.mainClassName}>
            <p className={commentClassNames.deletedText}>{deletedLabel}</p>
            {moreRepliesButton}
          </div>
        </article>
        {thread}
      </div>
    );
  }

  const article = (
    <article
      {...rest}
      ref={articleRef}
      className={view.rootClassName}
      aria-label={resolveCommentLabel({
        author,
        authorBadgeLabel: authorBadge ? (authorBadgeLabel ?? authorBadge) : undefined,
        time,
        timeTitle,
        replyPrefix: reply ? replyPrefix : undefined,
      })}
    >
      <Avatar
        size={28}
        src={former ? undefined : avatarSrc}
        className={view.avatarClassName}
        aria-hidden="true"
      >
        {initials}
      </Avatar>
      <div className={view.mainClassName}>
        <div className={view.headerClassName}>
          {authorBadge ? (
            <span className={view.authorGroupClassName}>
              <span className={view.authorClassName}>{author}</span>
              <Badge status="neutral">{authorBadge}</Badge>
            </span>
          ) : (
            <span className={view.authorClassName}>{author}</span>
          )}
          <span className={view.timeClassName} title={timeTitle}>
            {time}
          </span>
          {view.showEdited ? <span className={view.editedClassName}>· {editedLabel}</span> : null}
          {view.showActions ? (
            <span className={view.actionsClassName}>
              {view.showHeaderReactions ? reactions : null}
              {actionButtons}
            </span>
          ) : null}
        </div>
        {view.showEditor ? (
          <div className={view.editClassName}>
            <Textarea
              ref={setField}
              aria-label={editFieldLabel}
              // Способ отменить — в описании поля: скринридер прочтёт его, войдя в правку.
              aria-describedby={editHintId}
              autoGrow
              rows={2}
              maxRows={editMaxRows}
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
                disabled={!canSaveComment(draft, editError)}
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
        {view.showBodyReactions ? reactions : null}
        {view.showActionsRow ? (
          <div className={view.actionsRowClassName}>
            {view.showRowReactions ? reactions : null}
            {actionButtons}
          </div>
        ) : null}
        {moreRepliesButton}
      </div>
    </article>
  );

  // Корень и ветка — одним блоком (ревью #147): фрагмент у родителя с `gap`
  // (лента-колонка) разрывал бы ветку зазором и отрывал линию от плашки корня.
  return thread ? (
    <div className={commentClassNames.thread}>
      {article}
      {thread}
    </div>
  ) : (
    article
  );
};

/** Упоминание в тексте комментария: «@К. Кузнецова» акцентом. */
export const CommentMention: FC<CommentMentionProps> = ({
  href: hrefProp,
  onOpen: onOpenProp,
  onClick,
  tone = 'plain',
  former = false,
  className,
  children,
  ...spanRest
}) => {
  // Бывший участник — текст: ни ссылки, ни кнопки (K-41).
  const href = former ? undefined : hrefProp;
  const onOpen = former ? undefined : onOpenProp;
  // Атрибуты описаны для `span`, а корнем бывает и ссылка, и кнопка: набор
  // общий (HTMLAttributes), различается только тип элемента в событиях.
  const rest = spanRest as HTMLAttributes<HTMLElement>;
  const handleClick = onClick as MouseEventHandler<HTMLElement> | undefined;
  const clickable = Boolean(href) || Boolean(onOpen);
  const classes = [
    commentClassNames.mention,
    clickable && commentClassNames.mentionLink,
    tone === 'tint' && commentClassNames.mentionTint,
    former && commentClassNames.mentionFormer,
    className,
  ]
    .filter(Boolean)
    .join(' ');
  if (href) {
    return (
      <a
        {...rest}
        href={href}
        className={classes}
        onClick={(event) => {
          handleClick?.(event);
          if (event.defaultPrevented || !onOpen || !isPlainBreadcrumbClick(event)) {
            return;
          }
          event.preventDefault();
          onOpen();
        }}
      >
        {children}
      </a>
    );
  }
  if (onOpen) {
    return (
      <button
        {...rest}
        type="button"
        className={classes}
        onClick={(event) => {
          handleClick?.(event);
          if (!event.defaultPrevented) {
            onOpen();
          }
        }}
      >
        {children}
      </button>
    );
  }
  return (
    // Текст — как раньше: атрибуты и обработчики потребителя на корне.
    <span {...spanRest} {...{ onClick }} className={classes}>
      {children}
    </span>
  );
};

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

/** Ссылка потребителя — функция или объект. */
const assignRef = <T,>(ref: Ref<T> | undefined, value: T | null): void => {
  if (typeof ref === 'function') {
    ref(value);
  } else if (ref) {
    (ref as { current: T | null }).current = value;
  }
};
