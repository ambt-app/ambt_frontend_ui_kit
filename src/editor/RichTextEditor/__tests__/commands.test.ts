import { Editor, type JSONContent } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import { canInsertRichTextTable, canRunRichTextSlashBlock } from '../commands';
import { createRichTextExtensions } from '../extensions';

const editors: Editor[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

const p = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const cell = (type: string, text: string): JSONContent => ({
  type,
  attrs: { colspan: 1, rowspan: 1, colwidth: null },
  content: [p(text)],
});

/** Документ и каретка в начале текста `at`. */
const at = (content: JSONContent[], text: string): Editor => {
  const editor = new Editor({
    element: null,
    extensions: createRichTextExtensions({ mention: { current: null } }),
    content: { type: 'doc', content },
  });
  editors.push(editor);
  let pos = -1;
  editor.state.doc.descendants((node, offset) => {
    if (pos < 0 && node.isText && node.text === text) {
      pos = offset;
    }
  });
  editor.commands.setTextSelection(pos);
  return editor;
};

const TABLE: JSONContent = {
  type: 'table',
  content: [{ type: 'tableRow', content: [cell('tableHeader', 'Сервис')] }],
};
const TASKS: JSONContent = {
  type: 'taskList',
  content: [{ type: 'taskItem', attrs: { checked: false }, content: [p('Пункт')] }],
};
const CODE: JSONContent = {
  type: 'codeBlock',
  attrs: { language: null },
  content: [{ type: 'text', text: 'make' }],
};

describe('rich text commands — where a block fits (ADR-067, decision 6)', () => {
  it('puts a table only where the schema takes it', () => {
    expect(canInsertRichTextTable(at([p('Абзац')], 'Абзац'))).toBe(true);
    expect(canInsertRichTextTable(at([TABLE], 'Сервис'))).toBe(false);
    expect(canInsertRichTextTable(at([TASKS], 'Пункт'))).toBe(false);
    expect(canInsertRichTextTable(at([CODE], 'make'))).toBe(false);
  });

  it('offers in «/» only the blocks that fit the line', () => {
    const fits = (editor: Editor) =>
      (
        [
          'heading1',
          'bulletList',
          'table',
          'codeBlock',
          'blockquote',
          'horizontalRule',
          'image',
        ] as const
      ).filter((block) => canRunRichTextSlashBlock(editor, block));
    expect(fits(at([p('Абзац')], 'Абзац'))).toEqual([
      'heading1',
      'bulletList',
      'table',
      'codeBlock',
      'blockquote',
      'horizontalRule',
      'image',
    ]);
    // В ячейке — ровно абзац: ни заголовка, ни списка, ни таблицы.
    expect(fits(at([TABLE], 'Сервис'))).toEqual(['image']);
    expect(fits(at([TASKS], 'Пункт'))).not.toContain('table');
  });
});
