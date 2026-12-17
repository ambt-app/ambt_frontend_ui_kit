import { Editor, type JSONContent } from '@tiptap/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkRichTextDocument, type RichTextJSON } from '../../../core/RichText';
import { createRichTextExtensions } from '../extensions';

/** jsdom не знает `ClipboardEvent`, а `pasteHTML` ProseMirror его создаёт. */
if (typeof globalThis.ClipboardEvent === 'undefined') {
  class ClipboardEventStub extends Event {
    readonly clipboardData = null;
  }
  vi.stubGlobal('ClipboardEvent', ClipboardEventStub);
}

const ORIGIN = 'https://ambt.dev';
const editors: Editor[] = [];

const create = (origin: string | undefined, content: JSONContent | null = null): Editor => {
  const editor = new Editor({
    element: document.createElement('div'),
    extensions: createRichTextExtensions({
      mention: { current: null },
      entityLinkOrigin: () => origin,
    }),
    content,
  });
  editors.push(editor);
  return editor;
};

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

const inline = (editor: Editor): JSONContent[] => editor.getJSON().content?.[0]?.content ?? [];

/** Набор как у браузера: знак сначала предлагается `handleTextInput`. */
const type = (editor: Editor, text: string): void => {
  const { view } = editor;
  for (const char of text) {
    const { from, to } = view.state.selection;
    const insert = () => view.state.tr.insertText(char, from, to);
    const handled = view.someProp('handleTextInput', (handle) =>
      handle(view, from, to, char, insert),
    );
    if (!handled) {
      view.dispatch(insert());
    }
  }
};

/** Ссылка своего стенда — упоминание (ADR-074, решение 11; решение 12, п. 2). */
describe('rich text — own-stand links become references', () => {
  it('turns a pasted page link into a pageRef without the link mark', () => {
    const editor = create(ORIGIN);
    editor.view.pasteHTML(
      '<p>См. <a href="https://ambt.dev/wiki/p/21">https://ambt.dev/wiki/p/21</a></p>',
    );

    expect(inline(editor)).toEqual([
      { type: 'text', text: 'См. ' },
      { type: 'pageRef', attrs: { number: '21' } },
    ]);
    expect(checkRichTextDocument(editor.getJSON() as RichTextJSON)).toEqual([]);
  });

  it('turns a pasted plain task address into a taskRef', () => {
    const editor = create(ORIGIN);
    editor.view.pasteText('https://ambt.dev/tracker/t/TEST-16');

    expect(inline(editor)).toEqual([{ type: 'taskRef', attrs: { key: 'TEST-16' } }]);
  });

  it('turns every matching address of the pasted text and keeps the rest', () => {
    const editor = create(ORIGIN);
    editor.view.pasteHTML(
      '<p><a href="https://ambt.dev/wiki/p/21">https://ambt.dev/wiki/p/21</a> и ' +
        '<a href="https://ambt.dev/tracker/boards/7?task=DEV-3">https://ambt.dev/tracker/boards/7?task=DEV-3</a> и ' +
        '<a href="https://ambt.app/wiki/p/5">https://ambt.app/wiki/p/5</a></p>',
    );

    expect(inline(editor)).toEqual([
      { type: 'pageRef', attrs: { number: '21' } },
      { type: 'text', text: ' и ' },
      { type: 'taskRef', attrs: { key: 'DEV-3' } },
      { type: 'text', text: ' и ' },
      {
        type: 'text',
        text: 'https://ambt.app/wiki/p/5',
        marks: [{ type: 'link', attrs: { href: 'https://ambt.app/wiki/p/5' } }],
      },
    ]);
  });

  it('turns an autolinked address once a space follows it', () => {
    const editor = create(ORIGIN);
    type(editor, 'см. https://ambt.dev/wiki/p/21 ');

    expect(inline(editor)).toEqual([
      { type: 'text', text: 'см. ' },
      { type: 'pageRef', attrs: { number: '21' } },
      { type: 'text', text: ' ' },
    ]);
  });

  it('turns an autolinked task address whole, not the key inside it', () => {
    const editor = create(ORIGIN);
    type(editor, 'https://ambt.dev/tracker/t/TEST-16 ');

    expect(inline(editor)).toEqual([
      { type: 'taskRef', attrs: { key: 'TEST-16' } },
      { type: 'text', text: ' ' },
    ]);
  });

  it('gives the link back on undo right after the turn', () => {
    const editor = create(ORIGIN);
    editor.view.pasteText('https://ambt.dev/wiki/p/21');
    expect(inline(editor)).toEqual([{ type: 'pageRef', attrs: { number: '21' } }]);

    editor.commands.undo();

    expect(inline(editor)).toEqual([
      {
        type: 'text',
        text: 'https://ambt.dev/wiki/p/21',
        marks: [{ type: 'link', attrs: { href: 'https://ambt.dev/wiki/p/21' } }],
      },
    ]);
  });

  it.each([
    ['a captioned link', '<p><a href="https://ambt.dev/wiki/p/21">протокол</a></p>'],
    [
      'a comment address',
      '<p><a href="https://ambt.dev/tracker/t/TEST-16?comment=c1">https://ambt.dev/tracker/t/TEST-16?comment=c1</a></p>',
    ],
    [
      'a fragment',
      '<p><a href="https://ambt.dev/wiki/p/21#h-1">https://ambt.dev/wiki/p/21#h-1</a></p>',
    ],
    ['another stand', '<p><a href="https://ambt.app/wiki/p/21">https://ambt.app/wiki/p/21</a></p>'],
    ['an address in code', '<p><code>https://ambt.dev/wiki/p/21</code></p>'],
    ['an address in a code block', '<pre><code>https://ambt.dev/wiki/p/21</code></pre>'],
  ])('leaves %s as it is', (_name, html) => {
    const editor = create(ORIGIN);
    editor.view.pasteHTML(html);

    expect(JSON.stringify(editor.getJSON())).not.toMatch(/pageRef|taskRef/);
  });

  it('leaves links as links without an origin', () => {
    const editor = create(undefined);
    editor.view.pasteText('https://ambt.dev/wiki/p/21');

    expect(inline(editor)).toEqual([
      {
        type: 'text',
        text: 'https://ambt.dev/wiki/p/21',
        marks: [{ type: 'link', attrs: { href: 'https://ambt.dev/wiki/p/21' } }],
      },
    ]);
  });

  // Превращение — действие ввода: старые ссылки документа остаются.
  it('does not touch a stored link on an edit next to it', () => {
    const link = {
      type: 'text',
      text: 'https://ambt.dev/wiki/p/21',
      marks: [{ type: 'link', attrs: { href: 'https://ambt.dev/wiki/p/21' } }],
    };
    const editor = create(ORIGIN, {
      type: 'doc',
      content: [{ type: 'paragraph', content: [link] }],
    });
    editor.chain().setTextSelection({ from: 1, to: 27 }).toggleBold().run();
    editor.commands.setTextSelection(27);
    type(editor, ' ok ');

    expect(JSON.stringify(editor.getJSON())).not.toMatch(/pageRef/);
  });
});

describe('rich text — pageRef node', () => {
  it('keeps typed [[wiki:N]] as text', () => {
    const editor = create(ORIGIN);
    type(editor, '[[wiki:21]] ');

    expect(inline(editor)).toEqual([{ type: 'text', text: '[[wiki:21]] ' }]);
  });

  it('parses a copied node from HTML and drops a foreign number', () => {
    const editor = create(ORIGIN);
    editor.view.pasteHTML(
      '<p><span data-page-number="128">[[wiki:128]]</span> <span data-page-number="0x1">[[wiki:0x1]]</span></p>',
    );

    expect(inline(editor)).toEqual([
      { type: 'pageRef', attrs: { number: '128' } },
      { type: 'text', text: ' [[wiki:0x1]]' },
    ]);
  });

  it.each([
    [{ number: '0' }, 'pageRef.number'],
    [{ number: '021' }, 'pageRef.number'],
    [{ number: 21 }, 'pageRef.number'],
    [{ number: '1234567890123456789' }, 'pageRef.number'],
    [{ number: '21', title: 'x' }, 'pageRef.title'],
  ])('refuses %j', (attrs, construct) => {
    const doc: RichTextJSON = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'pageRef', attrs }] }],
    };
    expect(checkRichTextDocument(doc).map((issue) => issue.construct)).toContain(construct);
  });

  it('gives the token as plain text', () => {
    const editor = create(ORIGIN, {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'pageRef', attrs: { number: '128' } }] }],
    });

    expect(editor.getText()).toBe('[[wiki:128]]');
  });
});

// ADR-099, решение 7: адрес сообщения своего стенда при вставке становится чипом `messageRef`.
describe('rich text — own-stand message links become messageRef', () => {
  const MESSAGE = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
  const ADDRESS = `${ORIGIN}/chat/c/0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c10/m/${MESSAGE}`;

  it('turns a pasted message address into a messageRef without the link mark', () => {
    const editor = create(ORIGIN);
    editor.view.pasteHTML(`<p>См. <a href="${ADDRESS}">${ADDRESS}</a></p>`);

    expect(inline(editor)).toEqual([
      { type: 'text', text: 'См. ' },
      { type: 'messageRef', attrs: { id: MESSAGE } },
    ]);
    expect(checkRichTextDocument(editor.getJSON() as RichTextJSON)).toEqual([]);
  });

  it('turns a pasted plain address into a messageRef', () => {
    const editor = create(ORIGIN);
    editor.view.pasteText(ADDRESS);

    expect(inline(editor)).toEqual([{ type: 'messageRef', attrs: { id: MESSAGE } }]);
  });

  it('leaves a link of another stand or with a query as a link', () => {
    for (const href of [
      `https://evil.dev/chat/c/0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c10/m/${MESSAGE}`,
      `${ADDRESS}?around=1`,
    ]) {
      const editor = create(ORIGIN);
      editor.view.pasteText(href);
      expect(JSON.stringify(editor.getJSON())).not.toContain('messageRef');
    }
  });

  it('does nothing without the origin of the stand', () => {
    const editor = create(undefined);
    editor.view.pasteText(ADDRESS);

    expect(JSON.stringify(editor.getJSON())).not.toContain('messageRef');
  });

  it('prints the node as the token and keeps the typed token as text', () => {
    const editor = create(ORIGIN);
    editor.view.pasteText(ADDRESS);
    expect(editor.getText()).toBe(`[[chat:${MESSAGE}]]`);

    const typed = create(ORIGIN);
    type(typed, `[[chat:${MESSAGE}]] `);
    expect(JSON.stringify(typed.getJSON())).not.toContain('messageRef');
  });
});
