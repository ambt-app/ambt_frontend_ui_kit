import { Editor, type JSONContent } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RichTextJSON, RichTextProfile } from '../../../core/RichText';
import { createRichTextExtensions } from '../extensions';

/**
 * Вставка Markdown в редактор (ADR-067, решение 6, «Обновлено 2026-12-02»;
 * AMBT-324): когда разбирается, куда встаёт, два шага истории, правила вставки.
 */

/** jsdom не знает `ClipboardEvent`, а `pasteText` ProseMirror его создаёт. */
if (typeof globalThis.ClipboardEvent === 'undefined') {
  class ClipboardEventStub extends Event {
    readonly clipboardData = null;
  }
  vi.stubGlobal('ClipboardEvent', ClipboardEventStub);
}

const editors: Editor[] = [];
const create = (
  content: JSONContent | null = null,
  {
    profile = 'wiki',
    knowsPerson,
    knowsDepartment,
    knowsAttachment,
  }: {
    profile?: RichTextProfile;
    knowsPerson?: (id: string) => boolean;
    knowsDepartment?: (id: string) => boolean;
    knowsAttachment?: (id: string) => boolean;
  } = {},
): Editor => {
  const editor = new Editor({
    element: document.createElement('div'),
    extensions: createRichTextExtensions({
      profile,
      mention: { current: null },
      knowsPerson,
      knowsDepartment,
      knowsAttachment,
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

/** Вставка с буфером: `text/plain` и, если дан, `text/html` — как у настоящего события. */
const paste = (editor: Editor, text: string, html = ''): void => {
  const event = new ClipboardEvent('paste');
  Object.defineProperty(event, 'clipboardData', {
    value: {
      getData: (type: string) => (type === 'text/plain' ? text : type === 'text/html' ? html : ''),
      files: [],
      items: [],
      types: html ? ['text/plain', 'text/html'] : ['text/plain'],
    },
  });
  if (html) {
    editor.view.pasteHTML(html, event);
  } else {
    editor.view.pasteText(text, event);
  }
};

const json = (editor: Editor): RichTextJSON => editor.getJSON() as RichTextJSON;
const types = (editor: Editor): string[] => (json(editor).content ?? []).map((node) => node.type);
const plain = (editor: Editor): string => editor.getText({ blockSeparator: '\n' });

const README = `# Проект

Короткое **описание** и *курсив*, [документация](https://a.example/docs).

## Установка

- шаг один
- шаг два

Чек-лист:

- [ ] проверить
- [x] выкатить

\`\`\`bash
pnpm install
\`\`\`

| Имя | Роль |
| --- | --- |
| Анна | автор |
`;

describe('markdown paste', () => {
  it('turns pasted Markdown into formatting', () => {
    const editor = create();
    paste(editor, README);

    expect(types(editor)).toEqual([
      'heading',
      'paragraph',
      'heading',
      'bulletList',
      'paragraph',
      'taskList',
      'codeBlock',
      'table',
    ]);
    const intro = json(editor).content?.[1];
    expect(intro?.content).toEqual([
      { type: 'text', text: 'Короткое ' },
      { type: 'text', text: 'описание', marks: [{ type: 'bold' }] },
      { type: 'text', text: ' и ' },
      { type: 'text', text: 'курсив', marks: [{ type: 'italic' }] },
      { type: 'text', text: ', ' },
      {
        type: 'text',
        text: 'документация',
        marks: [{ type: 'link', attrs: { href: 'https://a.example/docs' } }],
      },
      { type: 'text', text: '.' },
    ]);
  });

  it('gives the raw text back on the first undo and the old document on the second', () => {
    const editor = create();
    paste(editor, '# Заголовок\n\n**жирный**');
    expect(types(editor)).toEqual(['heading', 'paragraph']);

    // Сырой текст — как простая вставка ProseMirror: строка — абзац, пустые
    // строки схлопываются.
    editor.commands.undo();
    expect(types(editor)).toEqual(['paragraph', 'paragraph']);
    expect(plain(editor)).toBe('# Заголовок\n**жирный**');

    editor.commands.undo();
    expect(plain(editor)).toBe('');
  });

  it('leaves plain text with "-" or "#" inside lines alone', () => {
    const editor = create();
    const text = 'Встреча 10-12 декабря, #тег и 5 - 3 = 2\n1990. Год основания';
    paste(editor, text);

    expect(types(editor)).toEqual(['paragraph', 'paragraph']);
    expect(plain(editor)).toBe(text);
  });

  it('takes HTML with markup the old way and parses HTML without it as text', () => {
    const editor = create();
    paste(editor, '# a', '<p># a</p>');
    expect(types(editor)).toEqual(['paragraph']);
    expect(plain(editor)).toBe('# a');

    const vscode = create();
    paste(
      vscode,
      '## Код\n\n- a\n- b',
      '<meta charset="utf-8"><div style="white-space: pre;"><div><span>## Код</span></div></div>',
    );
    expect(types(vscode)).toEqual(['heading', 'bulletList']);
  });

  it('pastes raw text inside a code block and with Shift', () => {
    const inCode = create({
      type: 'doc',
      content: [{ type: 'codeBlock', attrs: { language: null } }],
    });
    inCode.commands.setTextSelection(1);
    paste(inCode, '# не заголовок');
    expect(types(inCode)).toEqual(['codeBlock']);

    const shifted = create();
    (shifted.view as unknown as { input: { shiftKey: boolean } }).input.shiftKey = true;
    paste(shifted, '# не заголовок');
    expect(types(shifted)).toEqual(['paragraph']);
    expect(plain(shifted)).toBe('# не заголовок');
  });

  it('puts only inline content into a heading', () => {
    const editor = create({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Тема ' }] },
      ],
    });
    editor.commands.setTextSelection(6);
    paste(editor, 'с **жирным**');
    expect(json(editor).content?.[0]?.content).toEqual([
      { type: 'text', text: 'Тема с ' },
      { type: 'text', text: 'жирным', marks: [{ type: 'bold' }] },
    ]);

    const blocks = create({
      type: 'doc',
      content: [{ type: 'heading', attrs: { level: 2 } }],
    });
    blocks.commands.setTextSelection(1);
    paste(blocks, '- a\n- b');
    // Блоки в заголовок не встают: простой текст одной строкой (ревью ambt#283).
    expect(json(blocks).content).toEqual([
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '- a - b' }] },
    ]);
  });

  it('pastes blocks into a table cell as one line of plain text', () => {
    const cell = (type: string, text?: string) => ({
      type,
      attrs: { colspan: 1, rowspan: 1, colwidth: null },
      content: [
        text ? { type: 'paragraph', content: [{ type: 'text', text }] } : { type: 'paragraph' },
      ],
    });
    const editor = create({
      type: 'doc',
      content: [
        {
          type: 'table',
          content: [
            { type: 'tableRow', content: [cell('tableHeader', 'h')] },
            { type: 'tableRow', content: [cell('tableCell')] },
          ],
        },
      ],
    });
    // Позиция внутри абзаца второй ячейки.
    let inside = 0;
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'tableCell') {
        inside = pos + 2;
      }
    });
    editor.commands.setTextSelection(inside);
    paste(editor, '# Заголовок\n\n- раз\n- два');
    const row = json(editor).content?.[0]?.content?.[1];
    expect(row?.content?.[0]?.content).toEqual([
      { type: 'paragraph', content: [{ type: 'text', text: '# Заголовок - раз - два' }] },
    ]);
  });

  // Сервер отвергает голый `|` в коде ячейки (`table cell code`) — вставка
  // простым текстом, ни одна ячейка не теряется (ревью kit#144).
  it('pastes a table with a bare pipe inside code as plain text', () => {
    const editor = create();
    const md = '| a | b | c |\n| --- | --- | --- |\n| 1 | `x|y` | 2 |';
    paste(editor, md);
    expect(types(editor)).toEqual(['paragraph', 'paragraph', 'paragraph']);
    // Строки как есть; `` `x|y` `` правило вставки TipTap делает кодом, как у
    // любой простой вставки, — хвост `2` на месте.
    const row = json(editor).content?.[2]?.content;
    expect(row).toEqual([
      { type: 'text', text: '| 1 | ' },
      { type: 'text', text: 'x|y', marks: [{ type: 'code' }] },
      { type: 'text', text: ' | 2 |' },
    ]);
  });

  it('keeps a code block copied from the editor a code block', () => {
    const editor = create();
    paste(
      editor,
      '# не заголовок',
      '<pre data-pm-slice="0 0 []"><code># не заголовок</code></pre>',
    );
    expect(types(editor)).toEqual(['codeBlock']);
  });

  it('merges a single pasted paragraph into the paragraph at the caret', () => {
    const editor = create({
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'ab' }] }],
    });
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 2)));
    paste(editor, '**x**');
    expect(json(editor).content).toEqual([
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'a' },
          { type: 'text', text: 'x', marks: [{ type: 'bold' }] },
          { type: 'text', text: 'b' },
        ],
      },
    ]);
  });

  it('turns task keys into chips like a plain paste does', () => {
    const editor = create();
    paste(editor, '- сделать DEV-12\n- проверить OPS-7');
    const items = json(editor).content?.[0]?.content ?? [];
    expect(items.map((item) => item.content?.[0]?.content?.at(-1))).toEqual([
      { type: 'taskRef', attrs: { key: 'DEV-12' } },
      { type: 'taskRef', attrs: { key: 'OPS-7' } },
    ]);
  });

  it('keeps a mention only of a known person', () => {
    const id = '0b8f1c2e-5d4a-4c1e-9f3a-2b7c6d8e9f01';
    const known = create(null, { knowsPerson: (value) => value === id });
    paste(known, `## Встреча\n\n@[${id}]`);
    expect(json(known).content?.[1]?.content).toEqual([{ type: 'mention', attrs: { id } }]);

    const unknown = create();
    paste(unknown, `## Встреча\n\n@[${id}]`);
    expect(json(unknown).content?.[1]?.content).toEqual([{ type: 'text', text: `@[${id}]` }]);
  });

  it('has no image node in the tracker profile', () => {
    const editor = create(null, { profile: 'tracker' });
    paste(editor, '## Схема\n\n![схема](https://img.example/a.png)');
    expect(json(editor).content?.[1]?.content).toEqual([
      {
        type: 'text',
        text: 'схема',
        marks: [{ type: 'link', attrs: { href: 'https://img.example/a.png' } }],
      },
    ]);
  });

  it('keeps a known attachment image in the wiki and in the tracker (ADR-090, decision 7)', () => {
    const id = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
    const md = `## Схема\n\n![поток](attachment:${id})`;
    const image = { type: 'image', attrs: { attachmentId: id, width: 'full', caption: 'поток' } };
    const wiki = create(null, { knowsAttachment: (value) => value === id });
    paste(wiki, md);
    expect(json(wiki).content?.[1]).toEqual(image);

    const tracker = create(null, { profile: 'tracker', knowsAttachment: (value) => value === id });
    paste(tracker, md);
    expect(json(tracker).content?.[1]).toEqual(image);
  });

  it('leaves an image of another task as text in the tracker', () => {
    const md = '![поток](attachment:9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d)';
    const tracker = create(null, { profile: 'tracker', knowsAttachment: () => false });
    paste(tracker, md);
    expect(JSON.stringify(json(tracker))).not.toContain('"image"');
  });

  it('pastes a document deeper than the schema allows as plain text', () => {
    const editor = create();
    const deep = `${'> '.repeat(20)}глубоко`;
    paste(editor, deep);
    expect(types(editor)).toEqual(['paragraph']);
    expect(plain(editor)).toBe(deep);
  });
});

describe('typed markdown link', () => {
  const type = (editor: Editor, text: string): void => {
    for (const char of text) {
      const { from, to } = editor.state.selection;
      const handled = editor.view.someProp('handleTextInput', (f) =>
        f(editor.view, from, to, char, () => editor.state.tr.insertText(char, from, to)),
      );
      if (!handled) {
        editor.view.dispatch(editor.state.tr.insertText(char, from, to));
      }
    }
  };

  it('turns [text](https://…) into a link on the closing parenthesis', () => {
    const editor = create();
    type(editor, 'см. [док](https://a.example/x)');
    expect(json(editor).content?.[0]?.content).toEqual([
      { type: 'text', text: 'см. ' },
      {
        type: 'text',
        text: 'док',
        marks: [{ type: 'link', attrs: { href: 'https://a.example/x' } }],
      },
    ]);
  });

  it('leaves other schemes, images and escapes as text', () => {
    for (const text of [
      '[a](mailto:a@b.c)',
      '![a](https://a.example)',
      '\\[a](https://a.example)',
    ]) {
      const editor = create();
      type(editor, text);
      expect(plain(editor)).toBe(text);
    }
  });
});

// ADR-104, решение 1; AMBT-695: групповые упоминания во вставке — только профиль чата.
describe('markdown paste — group mentions', () => {
  const DEPARTMENT = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c22';
  const STRANGER = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c99';
  const knowsDepartment = (id: string): boolean => id === DEPARTMENT;
  const inline = (editor: Editor): RichTextJSON[] => json(editor).content?.[0]?.content ?? [];

  it('turns @[channel] and a known department into nodes in the chat', () => {
    const editor = create(null, { profile: 'chat', knowsDepartment });
    paste(editor, `**важно** @[channel] и @[dept:${DEPARTMENT}]`);

    expect(inline(editor).map((node) => node.type)).toEqual([
      'text',
      'text',
      'channelMention',
      'text',
      'departmentMention',
    ]);
    expect(inline(editor)[4]?.attrs).toEqual({ id: DEPARTMENT });
  });

  it('keeps a department the consumer does not know as text', () => {
    const editor = create(null, { profile: 'chat', knowsDepartment });
    paste(editor, `**важно** @[dept:${STRANGER}]`);

    expect(inline(editor).map((node) => node.type)).toEqual(['text', 'text']);
    expect(plain(editor)).toContain(`@[dept:${STRANGER}]`);
  });

  it('keeps the Markdown of a page and a task and the tokens as text outside the chat', () => {
    for (const profile of ['wiki', 'tracker'] as const) {
      const editor = create(null, { profile, knowsDepartment });
      paste(editor, `# Заголовок\n\n**важно** @[channel] и @[dept:${DEPARTMENT}]`);

      // Узла нет в схеме: будь он разобран, вставка целиком упала бы в простой текст.
      expect(types(editor)).toEqual(['heading', 'paragraph']);
      expect(plain(editor)).toContain(`@[channel] и @[dept:${DEPARTMENT}]`);
    }
  });
});
