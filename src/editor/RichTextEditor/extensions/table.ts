import type { Attributes } from '@tiptap/core';
import { TableCell, TableHeader, TableKit } from '@tiptap/extension-table';

/**
 * Таблица (ADR-067, решение 6): прямоугольная, первая строка — заголовки, в
 * ячейке ровно один абзац; объединения ячеек и ширины колонок нет. Ширину не
 * тянут мышью — колонки по содержимому, на узком экране таблица прокручивается.
 */
export const RichTextTable = TableKit.configure({
  table: { resizable: false, renderWrapper: true, allowTableNodeSelection: false },
  tableCell: false,
  tableHeader: false,
});

/**
 * Ячейка — `colspan`, `rowspan`, `colwidth` и ровно один абзац. Выравнивания
 * (`align`, TipTap 3.31) в схеме нет: без объявленного атрибута ProseMirror его
 * не примет ни из буфера, ни из команды.
 */
export const RichTextTableCell = TableCell.extend({
  content: 'paragraph',
  addAttributes() {
    const attributes: Attributes = { ...this.parent?.() };
    delete attributes.align;
    return attributes;
  },
});

export const RichTextTableHeader = TableHeader.extend({
  content: 'paragraph',
  addAttributes() {
    const attributes: Attributes = { ...this.parent?.() };
    delete attributes.align;
    return attributes;
  },
});
