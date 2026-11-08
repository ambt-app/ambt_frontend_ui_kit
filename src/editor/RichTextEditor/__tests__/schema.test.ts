import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Editor, type JSONContent } from '@tiptap/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkRichTextDocument, type RichTextJSON } from '../../../core/RichText';
import { createRichTextExtensions } from '../extensions';

// Под jsdom `import.meta.url` — не file:, поэтому путь от корня пакета.
const FIXTURES = join(process.cwd(), 'src/editor/fixtures');
const named = readdirSync(FIXTURES)
  .filter((file) => file.endsWith('.json'))
  .map(
    (file) =>
      [
        file.replace(/\.json$/, ''),
        JSON.parse(readFileSync(join(FIXTURES, file), 'utf8')) as RichTextJSON,
      ] as const,
  );

/** jsdom не знает `ClipboardEvent`, а `pasteHTML` ProseMirror его создаёт. */
if (typeof globalThis.ClipboardEvent === 'undefined') {
  class ClipboardEventStub extends Event {
    readonly clipboardData = null;
  }
  vi.stubGlobal('ClipboardEvent', ClipboardEventStub);
}

const editors: Editor[] = [];
const create = (
  content: JSONContent | string | null,
  { element = null, check = true }: { element?: HTMLElement | null; check?: boolean } = {},
): Editor => {
  const editor = new Editor({
    element,
    extensions: createRichTextExtensions({ mention: { current: null } }),
    content,
    enableContentCheck: check,
  });
  editors.push(editor);
  return editor;
};

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

describe('rich text schema — fixtures (ADR-067, decision 6)', () => {
  it('has a fixture for every node and mark of the whitelist', () => {
    const names = named.map(([name]) => name).sort();
    expect(names).toEqual(
      [
        'all',
        'blockquote',
        'bulletList',
        'codeBlock',
        'hardBreak',
        'heading',
        'horizontalRule',
        'image',
        'marks',
        'mention',
        'orderedList',
        'pageRef',
        'paragraph',
        'table',
        'taskList',
        'taskRef',
      ].sort(),
    );
  });

  it.each(named)('%s passes the whitelist', (_name, doc) => {
    expect(checkRichTextDocument(doc)).toEqual([]);
  });

  it.each(named)('%s survives getJSON(setContent(f))', (_name, doc) => {
    expect(create(doc as JSONContent).getJSON()).toEqual(doc);
  });
});

describe('rich text schema — no edits the person did not make', () => {
  // TrailingNode дописывал пустой абзац на любую транзакцию, даже на смену
  // выделения, если документ кончается не абзацем: щелчок становился правкой.
  it('keeps a document that ends in a heading as it is when the caret moves', () => {
    const doc: RichTextJSON = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Итог' }] },
      ],
    };
    const editor = create(doc as JSONContent, { element: document.createElement('div') });
    // Транзакция без правки — как от щелчка или стрелки.
    editor.view.dispatch(editor.state.tr.setMeta('click', true));
    expect(editor.getJSON()).toEqual(doc);
  });
});

describe('rich text schema — marks on inline atoms', () => {
  // Жирный поверх упоминания и ключа задачи ProseMirror ставит и на них.
  it('keeps bold over a mention and a task chip', () => {
    const doc: RichTextJSON = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Дежурный ' },
            {
              type: 'mention',
              attrs: { id: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11' },
              marks: [{ type: 'bold' }],
            },
            { type: 'taskRef', attrs: { key: 'DEV-14' }, marks: [{ type: 'bold' }] },
          ],
        },
      ],
    };
    expect(checkRichTextDocument(doc)).toEqual([]);
    expect(create(doc as JSONContent).getJSON()).toEqual(doc);
  });
});

describe('rich text schema — what the editor refuses', () => {
  it('reports a document with a node outside the whitelist', () => {
    const onContentError = vi.fn();
    const editor = new Editor({
      element: null,
      extensions: createRichTextExtensions({ mention: { current: null } }),
      content: { type: 'doc', content: [{ type: 'callout', content: [] }] },
      enableContentCheck: true,
      onContentError,
    });
    editors.push(editor);
    expect(onContentError).toHaveBeenCalledTimes(1);
  });

  // Чужой HTML (вставка, импорт) — без проверки содержимого: схема молча
  // отбрасывает то, чего нет в белом списке.
  it('builds only whitelisted nodes and marks from HTML', () => {
    const editor = create(
      [
        '<h5>Пятый</h5>',
        '<p><u>подчёркнутый</u> <span style="color:red">цвет</span></p>',
        '<ol type="a" start="2"><li><p>а</p></li></ol>',
        '<p><img src="https://example.com/x.png"><a href="javascript:alert(1)">скрипт</a></p>',
      ].join(''),
      { check: false },
    );
    const doc = editor.getJSON() as RichTextJSON;
    expect(checkRichTextDocument(doc)).toEqual([]);
    expect(doc.content?.[0]).toEqual({
      type: 'heading',
      attrs: { level: 3 },
      content: [{ type: 'text', text: 'Пятый' }],
    });
    expect(doc.content?.[2]?.attrs).toEqual({ start: 2 });
    expect(JSON.stringify(doc)).not.toMatch(/underline|color|javascript|example\.com/);
  });
});

describe('rich text schema — paste', () => {
  const paste = (html: string): RichTextJSON => {
    const editor = create(null, { element: document.createElement('div') });
    editor.view.pasteHTML(html);
    return editor.getJSON() as RichTextJSON;
  };

  it('drops control characters and keeps tabs only in code', () => {
    const doc = paste('<p>a\u0007b\u200Bc</p><pre><code>x\ty</code></pre>');
    expect(JSON.stringify(doc)).not.toMatch(/\\u0007/);
    expect(checkRichTextDocument(doc)).toEqual([]);
  });

  it('turns the first row of a pasted table into headers', () => {
    const doc = paste(
      '<table><tr><td><p>Сервис</p></td><td><p>Порт</p></td></tr><tr><td><p>gateway</p></td><td><p>8080</p></td></tr></table>',
    );
    const table = doc.content?.find((node) => node.type === 'table');
    expect(table?.content?.[0]?.content?.map((cell) => cell.type)).toEqual([
      'tableHeader',
      'tableHeader',
    ]);
    expect(checkRichTextDocument(doc)).toEqual([]);
  });

  it('pastes a table with merged cells as paragraphs, keeping the text', () => {
    const doc = paste(
      '<table><tr><th colspan="2"><p>Сводка</p></th></tr><tr><td><p>a</p></td><td><p>b</p></td></tr></table>',
    );
    expect(doc.content?.some((node) => node.type === 'table')).toBe(false);
    expect(JSON.stringify(doc)).toMatch(/Сводка.*"a".*"b"/);
    expect(checkRichTextDocument(doc)).toEqual([]);
  });

  it('lowercases or drops a pasted code language', () => {
    const doc = paste(
      '<pre><code class="language-Go">a</code></pre><pre><code class="language-much-longer-than-twenty">b</code></pre>',
    );
    const languages = doc.content
      ?.filter((node) => node.type === 'codeBlock')
      .map((node) => node.attrs?.language);
    expect(languages).toEqual(['go', null]);
  });

  it('keeps a pasted key with a suffix as text', () => {
    const doc = paste('<p>DEV-14-rc1 и OPS-7-notes, но OPS-8.</p>');
    expect(JSON.stringify(doc).match(/"key":"[^"]+"/g)).toEqual(['"key":"OPS-8"']);
  });

  it('makes task keys chips, but not in code or links', () => {
    const doc = paste(
      '<p>DEV-14 и <code>OPS-7</code> и <a href="https://x.dev">QA-3</a> и dev-1</p>',
    );
    const keys = JSON.stringify(doc).match(/"key":"[^"]+"/g);
    expect(keys).toEqual(['"key":"DEV-14"']);
    expect(checkRichTextDocument(doc)).toEqual([]);
  });
});

describe('rich text schema — Markdown shortcuts while typing (WK-13)', () => {
  // Набор как у браузера: знак сначала предлагается `handleTextInput` (там
  // живут сокращения), и только если его никто не забрал — вставляется.
  const typed = (text: string): RichTextJSON => {
    const editor = create(null, { element: document.createElement('div') });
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
    return editor.getJSON() as RichTextJSON;
  };
  const first = (text: string): RichTextJSON | undefined => typed(text).content?.[0];

  it.each([
    ['# ', 'heading', { level: 1 }],
    ['## ', 'heading', { level: 2 }],
    ['### ', 'heading', { level: 3 }],
    ['- ', 'bulletList', undefined],
    ['1. ', 'orderedList', { start: 1 }],
    ['[] ', 'taskList', undefined],
    ['``` ', 'codeBlock', { language: null }],
    ['> ', 'blockquote', undefined],
  ])('«%s» starts a %s', (shortcut, type, attrs) => {
    const node = first(shortcut);
    expect(node?.type).toBe(type);
    if (attrs) {
      expect(node?.attrs).toEqual(attrs);
    }
  });

  it('does not make a fourth heading level or a lettered list', () => {
    expect(first('#### ')?.type).toBe('paragraph');
    expect(first('a. ')?.type).toBe('paragraph');
  });

  it('turns a typed task key into a chip after a space or a sign', () => {
    const doc = typed('Задача DEV-14, и OPS-7 ');
    expect(doc.content?.[0]?.content).toEqual([
      { type: 'text', text: 'Задача ' },
      { type: 'taskRef', attrs: { key: 'DEV-14' } },
      { type: 'text', text: ', и ' },
      { type: 'taskRef', attrs: { key: 'OPS-7' } },
      { type: 'text', text: ' ' },
    ]);
  });

  it('keeps a key inside a word or in lower case as text', () => {
    const doc = typed('xDEV-14 dev-14 DEV-0 ');
    expect(JSON.stringify(doc)).not.toMatch(/taskRef/);
  });
});
