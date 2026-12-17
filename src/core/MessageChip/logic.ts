import { MESSAGE_ID_PATTERN } from '../RichText/schema';
import { messageChipClassNames } from './classNames';
import type { MessageChipNoteInput, MessageChipView, MessageChipViewInput } from './model/types';

/**
 * Чип сообщения чата в тексте сообщения, задачи, комментария и страницы вики
 * (K-63; ADR-099, решение 7): значок 13, «Автор:», начало текста и «· беседа».
 * Анатомия — как у `WikiPageChip` (K-38) и `TaskChip` (K-25). Наведение — рамка
 * --ink; «удалено» — пунктир и --sub, ссылка остаётся; «недоступно» (замок) и «нет
 * гранта» — пунктир, --sub и не ссылка. Сведения приносит потребитель: кит в API не
 * ходит (сводки `message-briefs`), подписи — тоже его (кит без i18n).
 */
export const resolveMessageChipView = ({
  unavailable,
  className,
}: MessageChipViewInput): MessageChipView => ({
  rootClassName: [messageChipClassNames.root, unavailable && messageChipClassNames.off, className]
    .filter(Boolean)
    .join(' '),
  iconClassName: messageChipClassNames.icon,
  authorClassName: messageChipClassNames.author,
  textClassName: messageChipClassNames.text,
  noteClassName: messageChipClassNames.note,
  icon: unavailable === 'notFound' ? 'lock' : unavailable === 'deleted' ? 'deleted' : 'chat',
  interactive: unavailable === undefined || unavailable === 'deleted',
  showExcerpt: unavailable === undefined,
});

/**
 * Подпись после «·»: беседа; «удалено»; «недоступно». У «нет гранта» подписи нет,
 * а беседу недоступное сообщение не раскрывает, даже если её передали.
 */
export const resolveMessageChipNote = ({
  note,
  unavailable,
  labels,
}: MessageChipNoteInput): string => {
  if (unavailable === 'deleted') {
    return labels.deleted;
  }
  if (unavailable === 'notFound') {
    return labels.notFound;
  }
  if (unavailable === 'noGrant') {
    return '';
  }
  return note ?? '';
};

/** Сообщение по адресу своего стенда: беседа и сообщение (ADR-099, решение 7). */
export interface MessageLinkTarget {
  channelId: string;
  messageId: string;
}

const MESSAGE_LINK_PATH = /^\/chat\/c\/([0-9a-f-]{36})\/m\/([0-9a-f-]{36})$/;

/**
 * Сообщение по ссылке своего стенда `/chat/c/<беседа>/m/<сообщение>`: вставленная или набранная в
 * текст, она становится чипом, как адрес задачи (ADR-074, решение 11). `null` — обычная ссылка.
 * Правила те же, что у `readEntityLinkTarget`: только абсолютный http(s) своего origin (без него —
 * `location.origin`), без параметров, фрагмента и лишних сегментов, id — UUID в нижнем регистре.
 */
export const readMessageLinkTarget = (href: string, origin?: string): MessageLinkTarget | null => {
  let own: string;
  try {
    own = origin === undefined ? window.location.origin : new URL(origin).origin;
  } catch {
    return null;
  }
  if (!own || own === 'null' || typeof href !== 'string' || href.includes('#')) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (
    (url.protocol !== 'https:' && url.protocol !== 'http:') ||
    url.origin !== own ||
    url.username !== '' ||
    url.password !== '' ||
    url.search !== ''
  ) {
    return null;
  }
  const match = MESSAGE_LINK_PATH.exec(url.pathname);
  const [, channelId = '', messageId = ''] = match ?? [];
  return MESSAGE_ID_PATTERN.test(channelId) && MESSAGE_ID_PATTERN.test(messageId)
    ? { channelId, messageId }
    : null;
};
