import type { Extensions } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { RichTextHeading } from './heading';
import { RichTextImage } from './image';
import { RichTextLink } from './link';
import { RichTextOrderedList, RichTextTaskItem, RichTextTaskList } from './lists';
import { createRichTextMention, type RichTextMentionBridge } from './mention';
import { RichTextSanitize } from './sanitize';
import { RichTextTable, RichTextTableCell, RichTextTableHeader } from './table';
import { RichTextTaskRef } from './taskRef';

export type { RichTextMentionBridge };

/**
 * Узлы и метки редактора — белый список ADR-067 (решение 6), и только он:
 * StarterKit без подчёркивания, без своей ссылки и заголовка и без
 * нумерованного списка с `type`; сверх него — чек-лист, таблица, картинка,
 * упоминание и ключ задачи. Сокращения `#`, `##`, `###`, `-`, `1.`, `[]`,
 * ` ``` `, `>` дают сами узлы.
 */
export const createRichTextExtensions = (mention: {
  current: RichTextMentionBridge | null;
}): Extensions => [
  StarterKit.configure({
    underline: false,
    link: false,
    heading: false,
    orderedList: false,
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
  RichTextImage,
  createRichTextMention(mention),
  RichTextTaskRef,
  RichTextSanitize,
];
