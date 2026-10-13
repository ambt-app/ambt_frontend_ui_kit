import type { Extensions } from '@tiptap/core';
import { Placeholder } from '@tiptap/extensions';
import StarterKit from '@tiptap/starter-kit';
import { richTextClassNames } from '../../../core/RichText';
import { RichTextHeading } from './heading';
import { RichTextImage } from './image';
import { RichTextLink } from './link';
import { RichTextOrderedList, RichTextTaskItem, RichTextTaskList } from './lists';
import { createRichTextMention, type RichTextMentionBridge } from './mention';
import { RichTextSanitize } from './sanitize';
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
  RichTextSlashBridge,
  RichTextTableLock,
  RichTextUploadsBridge,
};

/**
 * Узлы и метки редактора — белый список ADR-067 (решение 6), и только он:
 * StarterKit без подчёркивания, без своей ссылки и заголовка и без
 * нумерованного списка с `type`; сверх него — чек-лист, таблица, картинка,
 * упоминание и ключ задачи. Сокращения `#`, `##`, `###`, `-`, `1.`, `[]`,
 * ` ``` `, `>` дают сами узлы.
 */
export interface RichTextExtensionsInput {
  mention: { current: RichTextMentionBridge | null };
  slash?: { current: RichTextSlashBridge | null };
  /** Подпись пустой строки читается при каждой отрисовке: подписи меняются без пересоздания. */
  placeholder?: () => string;
  uploads?: { current: RichTextUploadsBridge | null };
  /** Есть ли загрузка: без неё файл над полем линии места не получает. */
  canDropFiles?: () => boolean;
  tableLock?: RichTextTableLock;
  cellMenu?: RichTextCellMenuBridge;
}

export const createRichTextExtensions = ({
  mention,
  slash = { current: null },
  placeholder = () => '',
  uploads = { current: null },
  canDropFiles = () => false,
  tableLock = { current: null },
  cellMenu = { current: null },
}: RichTextExtensionsInput): Extensions => [
  StarterKit.configure({
    underline: false,
    link: false,
    heading: false,
    orderedList: false,
    // Линия места вставки при перетаскивании — --accent (WK-15, `img-drop`).
    dropcursor: { color: 'var(--accent)', width: 2, class: richTextClassNames.dropCursor },
    // Без TrailingNode: он дописывает пустой абзац при первом же щелчке по
    // документу, который кончается заголовком, картинкой или таблицей, и это
    // уходило бы в onChange как правка. Встать после последнего блока даёт
    // Gapcursor.
    trailingNode: false,
  }),
  RichTextHeading,
  RichTextOrderedList,
  RichTextTaskList,
  RichTextTaskItem,
  RichTextLink,
  RichTextTable,
  RichTextTableHeader,
  RichTextTableCell,
  createRichTextTableRules(tableLock, cellMenu),
  RichTextImage,
  createRichTextUploads(uploads),
  createRichTextFileDrop(canDropFiles),
  createRichTextMention(mention),
  RichTextTaskRef,
  RichTextSanitize,
  createRichTextSlash(slash),
  // «Введите «/», чтобы выбрать блок» — на пустой строке с кареткой, только в правке.
  Placeholder.configure({ placeholder, showOnlyCurrent: true }),
];
