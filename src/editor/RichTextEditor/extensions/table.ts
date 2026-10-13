import { type Attributes, Extension } from '@tiptap/core';
import { TableCell, TableHeader, TableKit } from '@tiptap/extension-table';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { richTextClassNames } from '../../../core/RichText';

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

/** Замок 18 — тот же контур, что `LockIcon` из `@ambt-app/icons`. */
const LOCK_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<rect x="5" y="10.5" width="14" height="9.5" rx="2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** «Таблицу можно изменить с компьютера» под таблицей (WikiDoc :58, `tblLock`). */
const lockLine = (label: string): HTMLElement => {
  const line = document.createElement('div');
  line.className = richTextClassNames.tableLock;
  line.contentEditable = 'false';
  line.innerHTML = LOCK_SVG;
  line.append(label);
  return line;
};

/** Таблицы документа с позициями; внутрь абзацев не заходим. */
const tablesOf = (doc: PMNode): { node: PMNode; pos: number }[] => {
  const tables: { node: PMNode; pos: number }[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name === 'table') {
      tables.push({ node, pos });
      return false;
    }
    return !node.isTextblock;
  });
  return tables;
};

/** Узкая правка: подпись строки-замка под таблицей; `null` — правка таблиц открыта. */
export interface RichTextTableLock {
  current: string | null;
}

/** Открыть меню ячейки у каретки; `false` — меню нет (каретка не в таблице, 375). */
export interface RichTextCellMenuBridge {
  current: (() => boolean) | null;
}

export const RICH_TEXT_TABLE_KEY = new PluginKey('richTextTable');

/**
 * Форма таблицы и правка на 375 (ADR-067, решение 6; WK-15, WK-12.10).
 *
 * - Первая строка — заголовки, остальные — ячейки, что бы ни сделала команда:
 *   «Строка выше» над заголовками, удаление первой строки, вставка. Иначе
 *   документ не прошёл бы белый список.
 * - На 375 таблица только читается: правка внутри неё отклоняется, под ней —
 *   «Таблицу можно изменить с компьютера» с замком.
 * - Shift+F10 и Mod-Alt-Enter в ячейке открывают её меню (`CellMenu`).
 */
export const createRichTextTableRules = (
  lock: RichTextTableLock,
  cellMenu: RichTextCellMenuBridge = { current: null },
) =>
  Extension.create({
    name: 'richTextTableRules',

    // Меню ячейки с клавиатуры (WCAG 2.1.1): Tab в ячейке забирает переход по
    // ячейкам, поэтому — сочетание контекстного меню.
    addKeyboardShortcuts() {
      const open = (): boolean => cellMenu.current?.() ?? false;
      return { 'Shift-F10': open, 'Mod-Alt-Enter': open };
    },

    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: RICH_TEXT_TABLE_KEY,
          filterTransaction: (tr, state) => {
            if (lock.current === null || !tr.docChanged || tr.getMeta('richTextTableFix')) {
              return true;
            }
            const tables = tablesOf(state.doc);
            // Вставка нулевой ширины задевает таблицу, только если стоит внутри:
            // `pos < from < pos + nodeSize`. На границе (Enter в промежутке перед
            // таблицей) — правка документа вне таблицы.
            const hits = (from: number, to: number): boolean =>
              tables.some(({ node, pos }) => from < pos + node.nodeSize && to > pos);
            return !tr.steps.some((step) => {
              // Метки (жирный, ссылка) — шаги без карты позиций: их диапазон —
              // `from`/`to`, атрибуты узла — `pos`.
              const { from, to, pos } = step as { from?: number; to?: number; pos?: number };
              if (from !== undefined && to !== undefined) {
                return hits(from, to);
              }
              if (pos !== undefined) {
                return hits(pos, pos + 1);
              }
              let touches = false;
              step.getMap().forEach((start, end) => {
                touches ||= hits(start, end);
              });
              return touches;
            });
          },
          appendTransaction: (transactions, _old, state) => {
            if (!transactions.some((tr) => tr.docChanged)) {
              return null;
            }
            const { tableHeader, tableCell } = state.schema.nodes;
            if (!tableHeader || !tableCell) {
              return null;
            }
            const tr = state.tr;
            for (const { node, pos } of tablesOf(state.doc)) {
              node.forEach((row, rowOffset, rowIndex) => {
                const type = rowIndex === 0 ? tableHeader : tableCell;
                row.forEach((cell, cellOffset) => {
                  if (cell.type !== type) {
                    tr.setNodeMarkup(pos + 1 + rowOffset + 1 + cellOffset, type, cell.attrs);
                  }
                });
              });
            }
            return tr.docChanged ? tr.setMeta('richTextTableFix', true) : null;
          },
          props: {
            decorations: (state) => {
              const label = lock.current;
              if (label === null) {
                return DecorationSet.empty;
              }
              return DecorationSet.create(
                state.doc,
                tablesOf(state.doc).map(({ node, pos }) =>
                  Decoration.widget(pos + node.nodeSize, () => lockLine(label), {
                    key: `lock:${label}`,
                    side: -1,
                  }),
                ),
              );
            },
          },
        }),
      ];
    },
  });
