import { commentClassNames } from './classNames';
import type { CommentLabelInput, CommentView, CommentViewInput } from './model/types';

/**
 * Комментарий ленты и его правка на месте (K-16; NF-07.1…07.22; ADR-064).
 *
 * Шапка: плашка 28, имя или «Бывший участник», время, «· изменён», справа —
 * «Изменить» и «Удалить» текстом. Тело — то, что передал потребитель, только
 * текстовыми узлами: разбор упоминаний и ссылок — его (у трекера `@[uuid]`),
 * кит даёт им оформление (`commentClassNames.mention`, `.link`) и правило
 * безопасной ссылки (`isCommentLinkHref`). Правка — `Textarea` кита на месте
 * текста с «Отмена / Сохранить»; Esc отменяет, пустым сохранить нельзя.
 */
export const resolveCommentView = ({
  highlighted = false,
  former = false,
  editing = false,
  edited = false,
  canEdit = false,
  canDelete = false,
  className,
}: CommentViewInput): CommentView => ({
  rootClassName: [
    commentClassNames.root,
    highlighted && commentClassNames.highlighted,
    former && commentClassNames.former,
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
  bodyClassName: commentClassNames.body,
  editClassName: commentClassNames.edit,
  editFooterClassName: commentClassNames.editFooter,
  editHintClassName: commentClassNames.editHint,
  showEdited: edited,
  showActions: !editing && (canEdit || canDelete),
  showEdit: !editing && canEdit,
  showDelete: !editing && canDelete,
  showEditor: editing,
});

/**
 * Доступное имя комментария: кто и когда — точным временем, если оно есть
 * («Д. Соколова, 5 октября 2026, 14:20»). На таче системной подсказки нет, и
 * точное время приходит только так. Метка автора встаёт после имени словами
 * потребителя: «К. Кузнецова через AI-агента, …» (K-32, NF-07.28).
 */
export const resolveCommentLabel = ({
  author,
  authorBadgeLabel,
  time,
  timeTitle,
}: CommentLabelInput): string =>
  `${authorBadgeLabel ? `${author} ${authorBadgeLabel}` : author}, ${timeTitle || time}`;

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
