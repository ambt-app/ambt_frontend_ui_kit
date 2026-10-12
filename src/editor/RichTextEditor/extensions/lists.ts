import type { Attributes } from '@tiptap/core';
import { OrderedList, TaskItem, TaskList } from '@tiptap/extension-list';

/**
 * Нумерованный список без атрибута `type`: TipTap 3.31 ставит «a», «i» по
 * маркеру и при вставке, а схема (ADR-067, решение 6) знает только `start`.
 * Без объявленного атрибута ProseMirror его просто не принимает — ни из
 * сокращения, ни из буфера.
 */
export const RichTextOrderedList = OrderedList.extend({
  addAttributes() {
    const attributes: Attributes = { ...this.parent?.() };
    delete attributes.type;
    return attributes;
  },
});

/** Чек-лист: пункт — только абзацы, без вложенных списков (решение 6). */
export const RichTextTaskList = TaskList;

/**
 * Пункт чек-листа. В чтении флажок не переключается: отметка — правка
 * документа, а правка — только в режиме правки.
 */
export const RichTextTaskItem = TaskItem.configure({
  nested: false,
  onReadOnlyChecked: () => false,
  // Имя флажка — текст пункта, без английской приставки TipTap.
  a11y: { checkboxLabel: (node) => node.textContent },
});
