import { commentClassNames } from './classNames';
import type { CommentLabelInput, CommentView, CommentViewInput } from './model/types';

/**
 * Комментарий ленты и его правка на месте (K-16; NF-07.1…07.22; ADR-064), ответ в
 * ветке и заглушка удалённого корня (ADR-082, NF-21), место ряда реакций (ADR-083,
 * NF-22).
 *
 * Шапка: плашка 28, имя или «Бывший участник», время, «· изменён», справа —
 * «Ответить», «Изменить» и «Удалить» текстом. На узкой ширине (NF-21.3) действия —
 * отдельной строкой под текстом и реакциями. Тело — то, что передал потребитель,
 * только текстовыми узлами: разбор упоминаний и ссылок — его (у трекера `@[uuid]`),
 * кит даёт им оформление (`commentClassNames.mention`, `.link`) и правило
 * безопасной ссылки (`isCommentLinkHref`). Правка — `Textarea` кита на месте
 * текста с «Отмена / Сохранить»; Esc отменяет, пустым сохранить нельзя.
 *
 * Реакции (слот): есть хоть одна — ряд под текстом; нет — одна кнопка «Добавить
 * реакцию» встаёт к действиям, перед «Ответить». Заглушка — без шапки, действий
 * и реакций.
 */
export const resolveCommentView = ({
  highlighted = false,
  former = false,
  editing = false,
  edited = false,
  canEdit = false,
  canDelete = false,
  canReply = false,
  reply = false,
  deleted = false,
  narrow = false,
  hasReactions = false,
  reactionsInActions = false,
  className,
}: CommentViewInput): CommentView => {
  const live = !deleted;
  const acting = live && !editing;
  const hasAction = canEdit || canDelete || canReply;
  // Кнопка реакции без ряда встаёт к действиям; в правке её нет, как и действий.
  const reactionButton = acting && hasReactions && reactionsInActions;
  return {
    rootClassName: [
      commentClassNames.root,
      highlighted && commentClassNames.highlighted,
      former && commentClassNames.former,
      reply && commentClassNames.reply,
      deleted && commentClassNames.deleted,
      className,
    ]
      .filter(Boolean)
      .join(' '),
    avatarClassName: commentClassNames.avatar,
    mainClassName: commentClassNames.main,
    headerClassName: commentClassNames.header,
    authorClassName: commentClassNames.author,
    authorGroupClassName: commentClassNames.authorGroup,
    timeClassName: commentClassNames.time,
    editedClassName: commentClassNames.edited,
    actionsClassName: commentClassNames.actions,
    actionsRowClassName: commentClassNames.actionsRow,
    bodyClassName: commentClassNames.body,
    reactionsClassName: commentClassNames.reactions,
    editClassName: commentClassNames.edit,
    editFooterClassName: commentClassNames.editFooter,
    editHintClassName: commentClassNames.editHint,
    showEdited: live && edited,
    showHeader: live,
    showActions: acting && !narrow && (hasAction || reactionButton),
    showActionsRow: acting && narrow && (hasAction || reactionButton),
    showReply: acting && canReply,
    showEdit: acting && canEdit,
    showDelete: acting && canDelete,
    showHeaderReactions: reactionButton && !narrow,
    showRowReactions: reactionButton && narrow,
    // В правке ряда нет, как и действий (ревью #147): снятая последняя реакция
    // убрала бы ряд без замены, и фокус упал бы мимо поля правки.
    showBodyReactions: acting && hasReactions && !reactionsInActions,
    showEditor: live && editing,
  };
};

/**
 * Доступное имя комментария: кто и когда — точным временем, если оно есть
 * («Д. Соколова, 5 октября 2026, 14:20»). На таче системной подсказки нет, и
 * точное время приходит только так. Метка автора встаёт после имени словами
 * потребителя: «К. Кузнецова через AI-агента, …» (K-32, NF-07.28). Ответ — с
 * приставкой: «Ответ · Т. Алиев, 5 октября 2026, 14:23» (NF-21).
 */
export const resolveCommentLabel = ({
  author,
  authorBadgeLabel,
  time,
  timeTitle,
  replyPrefix,
}: CommentLabelInput): string => {
  const who = `${authorBadgeLabel ? `${author} ${authorBadgeLabel}` : author}, ${timeTitle || time}`;
  return replyPrefix ? `${replyPrefix} · ${who}` : who;
};

/**
 * Сохранить правку можно, только если в ней есть что-то кроме пробелов и нет
 * ошибки (длина сверх предела): такой текст потребитель всё равно не отправит.
 */
export const canSaveComment = (draft: string, error?: string): boolean =>
  draft.trim().length > 0 && !error;

/**
 * Ссылкой в тексте становится только `http://` и `https://` (ADR-064): другие
 * схемы (`javascript:`, `data:`) — текст. Белый список, а не фильтр.
 */
export const isCommentLinkHref = (href: string): boolean => /^https?:\/\/\S+$/i.test(href);
