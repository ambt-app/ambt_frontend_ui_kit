import type { Extensions } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { type RichTextProfile, richTextClassNames } from '../../../core/RichText';
import type { RichTextEmptyHints } from '../model/types';
import { RichTextChannelMention } from './channelMention';
import { RichTextDepartmentMention } from './departmentMention';
import { createRichTextEntityLinks } from './entityLinks';
import { RichTextHeading } from './heading';
import { RichTextImage } from './image';
import { RichTextLink } from './link';
import { RichTextOrderedList, RichTextTaskItem, RichTextTaskList } from './lists';
import { createRichTextMarkdownPaste } from './markdownPaste';
import { createRichTextMention, type RichTextMentionBridge } from './mention';
import { RichTextMessageRef } from './messageRef';
import { RichTextPageRef } from './pageRef';
import { createRichTextPageSuggest, type RichTextPageSuggestBridge } from './pageSuggest';
import { createRichTextPlaceholder } from './placeholder';
import { createRichTextReadingCode } from './readingCode';
import { createRichTextForeignImages, RichTextSanitize } from './sanitize';
import { createRichTextSlash, type RichTextSlashBridge } from './slash';
import {
  createRichTextTableRules,
  type RichTextCellMenuBridge,
  RichTextTable,
  RichTextTableCell,
  RichTextTableHeader,
  type RichTextTableLock,
} from './table';
import { RichTextTaskRef } from './taskRef';
import {
  createRichTextFileDrop,
  createRichTextUploads,
  type RichTextUploadsBridge,
} from './uploads';

export type {
  RichTextCellMenuBridge,
  RichTextMentionBridge,
  RichTextPageSuggestBridge,
  RichTextSlashBridge,
  RichTextTableLock,
  RichTextUploadsBridge,
};

/**
 * Узлы и метки редактора — белый список ADR-067 (решение 6), и только он:
 * StarterKit без подчёркивания, без своей ссылки и заголовка и без
 * нумерованного списка с `type`; сверх него — чек-лист, таблица, картинка,
 * упоминание, ключ задачи, страница вики и сообщение чата; у профиля `chat` ещё отдел и @канал. Сокращения `#`, `##`, `###`, `-`, `1.`, `[]`,
 * ` ``` `, `>` дают сами узлы.
 *
 * Профиль `tracker` — тот же список, с картинкой (ADR-090, решение 7; раньше её
 * не было, ADR-078, решение 2). Вставка в трекере срезает чужую картинку — id
 * не файл этой задачи (`knowsAttachment`) и не узел этого документа: подпись
 * остаётся абзацем, иначе сервер отверг бы сохранение.
 */
export interface RichTextExtensionsInput {
  /** Профиль схемы; по умолчанию `wiki`. Задаётся при создании редактора. */
  profile?: RichTextProfile;
  mention: { current: RichTextMentionBridge | null };
  /** Подсказка страниц «[[»; `pageSuggest` — есть ли потребитель, читается на вводе. */
  pages?: { current: RichTextPageSuggestBridge | null };
  pageSuggest?: () => boolean;
  slash?: { current: RichTextSlashBridge | null };
  /** Подпись пустой строки читается при каждой отрисовке: подписи меняются без пересоздания. */
  placeholder?: () => string;
  /** Подсказки пустых строк по узлу-родителю — читаются так же, при каждой отрисовке. */
  emptyHints?: () => RichTextEmptyHints;
  /** Имя блока кода в чтении («Блок кода») — область с фокусом для прокрутки вбок. */
  codeBlockLabel?: () => string;
  uploads?: { current: RichTextUploadsBridge | null };
  /** Есть ли загрузка: без неё файл над полем линии места не получает. */
  canDropFiles?: () => boolean;
  tableLock?: RichTextTableLock;
  cellMenu?: RichTextCellMenuBridge;
  /**
   * Origin своего стенда (ADR-074, решение 11): ссылка на задачу или страницу
   * с него при вставке и автоссылке становится узлом. Читается при каждом
   * вводе; `undefined` — ссылки остаются ссылками.
   */
  entityLinkOrigin?: () => string | undefined;
  /**
   * Знает ли потребитель человека (`resolvePerson`): `@[uuid]` во вставке
   * Markdown становится упоминанием только тогда (ADR-067, решение 6, «Обновлено
   * 2026-12-02»). Читается на каждой вставке.
   */
  knowsPerson?: (id: string) => boolean;
  /**
   * Знает ли потребитель отдел (`resolveDepartment`): `@[dept:<uuid>]` во вставке Markdown становится
   * упоминанием только тогда, как у человека; только `chat`. Читается на каждой вставке.
   */
  knowsDepartment?: (id: string) => boolean;
  /**
   * Знает ли потребитель вложение этой страницы или задачи (`resolveImage`):
   * `![подпись](attachment:<uuid>)` во вставке Markdown становится картинкой
   * только тогда; в трекере ещё и HTML-вставка срезает картинку с незнакомым id.
   * Читается на каждой вставке.
   */
  knowsAttachment?: (id: string) => boolean;
}

export const createRichTextExtensions = ({
  profile = 'wiki',
  mention,
  pages = { current: null },
  pageSuggest = () => false,
  slash = { current: null },
  placeholder = () => '',
  emptyHints = () => ({}),
  codeBlockLabel = () => 'Code block',
  uploads = { current: null },
  canDropFiles = () => false,
  tableLock = { current: null },
  cellMenu = { current: null },
  entityLinkOrigin = () => undefined,
  knowsPerson = () => false,
  knowsDepartment = () => false,
  knowsAttachment = () => false,
}: RichTextExtensionsInput): Extensions => {
  const chat = profile === 'chat';
  return [
    StarterKit.configure({
      underline: false,
      link: false,
      heading: false,
      orderedList: false,
      // В чате линии нет: профиль её не знает (`{{ ---}}` остаётся текстом).
      horizontalRule: chat ? false : undefined,
      // Линия места вставки при перетаскивании — --accent (WK-15, `img-drop`).
      dropcursor: { color: 'var(--accent)', width: 2, class: richTextClassNames.dropCursor },
      // Без TrailingNode: он дописывает пустой абзац при первом же щелчке по
      // документу, который кончается заголовком, картинкой или таблицей, и это
      // уходило бы в onChange как правка. Встать после последнего блока даёт
      // Gapcursor.
      trailingNode: false,
    }),
    // Профиль `chat` (ADR-099, решение 2): абзацы, списки, цитата, блок кода и
    // строчные узлы. Заголовка, чек-листа, таблицы, картинки и меню «/» нет — их
    // сокращения (`#`, `[]`, `|`) остаются обычным текстом. У прочих профилей порядок
    // прежний: Heading, OrderedList, TaskList, TaskItem, Link, таблица, картинка.
    ...(chat ? [] : [RichTextHeading]),
    RichTextOrderedList,
    ...(chat ? [] : [RichTextTaskList, RichTextTaskItem]),
    RichTextLink,
    ...(chat
      ? []
      : [
          RichTextTable,
          RichTextTableHeader,
          RichTextTableCell,
          createRichTextTableRules(tableLock, cellMenu),
          RichTextImage,
          createRichTextUploads(uploads),
          createRichTextFileDrop(canDropFiles),
        ]),
    createRichTextMention(mention),
    createRichTextPageSuggest(pages, pageSuggest),
    RichTextTaskRef,
    RichTextPageRef,
    RichTextMessageRef,
    // Групповые упоминания — только чат (ADR-104, решение 1): у задачи и страницы их нет.
    ...(chat ? [RichTextDepartmentMention, RichTextChannelMention] : []),
    // После ссылки и ключа задачи: видит метку `link` автоссылки и правил вставки.
    createRichTextEntityLinks(entityLinkOrigin),
    RichTextSanitize,
    ...(profile === 'tracker' ? [createRichTextForeignImages(knowsAttachment)] : []),
    // Вставка Markdown: после ссылки (её вставка адреса поверх выделения — раньше)
    // и до прочих — её второй шаг сам помечен вставкой для правил ключа и ссылок.
    createRichTextMarkdownPaste({ profile, knowsPerson, knowsDepartment, knowsAttachment }),
    ...(chat ? [] : [createRichTextSlash(slash)]),
    // «Введите «/», чтобы выбрать блок» — на пустой строке с кареткой, своя
    // подсказка узла — и без неё (WK-21.5); только в правке.
    createRichTextPlaceholder({ placeholder, emptyHints }),
    createRichTextReadingCode(codeBlockLabel),
  ];
};
