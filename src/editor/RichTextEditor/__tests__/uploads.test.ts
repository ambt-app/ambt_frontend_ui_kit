import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRichTextExtensions } from '../extensions';
import {
  addRichTextUpload,
  findRichTextUpload,
  finishRichTextUpload,
  resolveRichTextDropPos,
} from '../extensions/uploads';

const IMAGE = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c21';
const editors: Editor[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

const create = (): Editor => {
  const editor = new Editor({
    element: document.createElement('div'),
    extensions: createRichTextExtensions({
      mention: { current: null },
      uploads: { current: { element: () => document.createElement('div') } },
    }),
    content: {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Первый' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Второй' }] },
      ],
    },
  });
  editors.push(editor);
  return editor;
};

describe('rich text uploads — place of the image', () => {
  // Правка поверх места загрузки уносит его позицию в текст; картинка всё равно
  // встаёт блоком, а не роняет вставку.
  it('lands the image on a block boundary after an edit across the placeholder', () => {
    const editor = create();
    // Граница между абзацами: 1 + «Первый» (6) + 1 = 8.
    editor.view.dispatch(addRichTextUpload(editor.state.tr, 'u1', 8));
    editor.view.dispatch(editor.state.tr.insertText('x', 3, 12));
    const mapped = findRichTextUpload(editor.state, 'u1');
    expect(mapped).not.toBeNull();
    expect(editor.state.doc.resolve(mapped ?? 0).parent.isTextblock).toBe(true);

    const image = editor.schema.nodes.image?.create({
      attachmentId: IMAGE,
      width: 'full',
      caption: null,
    });
    const tr = image ? finishRichTextUpload(editor.state, 'u1', image) : null;
    expect(tr).not.toBeNull();
    if (tr) {
      editor.view.dispatch(tr);
    }
    expect(editor.getJSON().content?.map((node) => node.type)).toEqual(['paragraph', 'image']);
    expect(findRichTextUpload(editor.state, 'u1')).toBeNull();
  });

  // «Выделить всё» и удаление не теряют загрузку: картинка встаёт, когда придёт.
  it('keeps the upload when everything around it is deleted', () => {
    const editor = create();
    editor.view.dispatch(addRichTextUpload(editor.state.tr, 'u2', 8));
    editor.commands.selectAll();
    editor.commands.deleteSelection();
    expect(findRichTextUpload(editor.state, 'u2')).not.toBeNull();

    const image = editor.schema.nodes.image?.create({
      attachmentId: IMAGE,
      width: 'full',
      caption: null,
    });
    const tr = image ? finishRichTextUpload(editor.state, 'u2', image) : null;
    if (tr) {
      editor.view.dispatch(tr);
    }
    expect(editor.getJSON().content?.map((node) => node.type)).toContain('image');
  });

  // Линия места вставки и место картинки — одна граница блока.
  it('drops a file before a block in its upper half and after it in the lower', () => {
    const editor = create();
    const { view } = editor;
    vi.spyOn(view, 'posAtCoords').mockReturnValue({ pos: 3, inside: -1 });
    const paragraph = view.nodeDOM(0) as HTMLElement;
    vi.spyOn(paragraph, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 100, 600, 40));
    expect(resolveRichTextDropPos(view, { left: 10, top: 110 })).toBe(0);
    expect(resolveRichTextDropPos(view, { left: 10, top: 130 })).toBe(8);
  });
});
