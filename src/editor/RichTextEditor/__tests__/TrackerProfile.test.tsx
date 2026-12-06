import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Editor, type JSONContent } from '@tiptap/core';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { checkRichTextDocument, type RichTextJSON } from '../../../core/RichText';
import { createRichTextExtensions } from '../extensions';
import type { RichTextDocument, RichTextEditorProps } from '../model/types';
import { RichTextEditor } from '../RichTextEditor';

/**
 * Режим полей трекера (K-57; ADR-078, решения 2 и 9; AMBT-273): профиль
 * `tracker`, панель без селекта стиля, ⌘/Ctrl+↵, длина проекции, подсказка «[[».
 * С ADR-090 (решение 7) — картинка, «Файл» и бросок файлов, как в вики.
 */

const layout = {
  rects: Range.prototype.getClientRects,
  rect: Range.prototype.getBoundingClientRect,
  point: document.elementFromPoint,
};
beforeAll(() => {
  Range.prototype.getClientRects = () =>
    Object.assign([] as DOMRect[], { item: () => null }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  document.elementFromPoint = () => null;
});
afterAll(() => {
  Range.prototype.getClientRects = layout.rects;
  Range.prototype.getBoundingClientRect = layout.rect;
  document.elementFromPoint = layout.point;
});

/** jsdom не знает `ClipboardEvent`, а `pasteHTML` ProseMirror его создаёт. */
if (typeof globalThis.ClipboardEvent === 'undefined') {
  class ClipboardEventStub extends Event {
    readonly clipboardData = null;
  }
  vi.stubGlobal('ClipboardEvent', ClipboardEventStub);
}

const EMPTY: RichTextDocument = { type: 'doc', content: [{ type: 'paragraph' }] };
const DOC: RichTextDocument = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Вход падает' }] }],
};
const LABELS: RichTextEditorProps['labels'] = {
  toolbar: 'Оформление текста',
  textStyle: 'Стиль текста',
  textStyles: { paragraph: 'Абзац' },
  blocksTitle: 'Блоки',
  actions: { image: 'Картинка', file: 'Файл', table: 'Таблица', bold: 'Жирный' },
  pageList: 'Связать со страницей',
  pageEmpty: 'Страниц не нашли',
};

const field = (): HTMLElement => screen.getByRole('textbox', { name: 'Описание' });

const setup = (props: Partial<RichTextEditorProps> = {}) => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  const view = render(
    <RichTextEditor
      content={DOC}
      label="Описание"
      labels={LABELS}
      presentation="panel"
      profile="tracker"
      onChange={onChange}
      {...props}
    />,
  );
  return { user, onChange, ...view };
};

describe('RichTextEditor — tracker profile: toolbar and «/»', () => {
  it('has image and file when the consumer passes uploads (ADR-090, decision 7)', () => {
    setup({ uploadImage: vi.fn(), onAttachFile: vi.fn() });
    const toolbar = screen.getByRole('toolbar', { name: 'Оформление текста' });
    expect(within(toolbar).getByRole('button', { name: 'Таблица' })).toBeInTheDocument();
    expect(within(toolbar).getByRole('button', { name: 'Картинка' })).toBeInTheDocument();
    expect(within(toolbar).getByRole('button', { name: 'Файл' })).toBeInTheDocument();
    expect(
      within(toolbar).getByRole('button', { name: 'Стиль текста: Абзац' }),
    ).toBeInTheDocument();
  });

  it('drops the text style menu for the narrow field and keeps one Tab stop', () => {
    setup({ textStyleMenu: false });
    const toolbar = screen.getByRole('toolbar', { name: 'Оформление текста' });
    expect(within(toolbar).queryByRole('button', { name: /Стиль текста/ })).toBeNull();
    const stops = within(toolbar)
      .getAllByRole('button')
      .filter((button) => button.getAttribute('tabindex') === '0');
    expect(stops).toHaveLength(1);
    expect(stops[0]).toHaveAccessibleName('Жирный');
  });

  it('has no image and no file without uploads', () => {
    setup();
    const toolbar = screen.getByRole('toolbar', { name: 'Оформление текста' });
    expect(within(toolbar).queryByRole('button', { name: 'Картинка' })).toBeNull();
    expect(within(toolbar).queryByRole('button', { name: 'Файл' })).toBeNull();
  });

  it('has no image on 375 even with uploads (WK-12.10)', () => {
    setup({ presentation: 'sheet', uploadImage: vi.fn() });
    expect(screen.queryByRole('button', { name: 'Картинка' })).toBeNull();
  });

  it('lists twelve blocks after «/» with uploads and ten without', async () => {
    const { user, unmount } = setup({
      content: EMPTY,
      uploadImage: vi.fn(),
      onAttachFile: vi.fn(),
    });
    await user.click(field());
    await user.keyboard('/');
    const list = screen.getByRole('listbox', { name: 'Блоки' });
    expect(within(list).getAllByRole('option')).toHaveLength(12);
    unmount();

    const second = setup({ content: EMPTY });
    await second.user.click(field());
    await second.user.keyboard('/');
    expect(
      within(screen.getByRole('listbox', { name: 'Блоки' })).getAllByRole('option'),
    ).toHaveLength(10);
  });

  it('opens a document with an image and shows it by the resolver', async () => {
    const id = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
    const image: RichTextDocument = {
      type: 'doc',
      content: [{ type: 'image', attrs: { attachmentId: id, width: 'full', caption: 'Вход' } }],
    };
    setup({
      content: image,
      editable: false,
      resolveImage: (value) => (value === id ? { src: '/f/1', name: 'вход-502.png' } : null),
    });
    const img = await screen.findByRole('img', { name: 'Вход' });
    expect(img).toHaveAttribute('src', '/f/1');
    expect(img).toHaveAttribute('loading', 'lazy');
  });

  it('shows «Image deleted» for an image whose file is gone', async () => {
    const image: RichTextDocument = {
      type: 'doc',
      content: [
        {
          type: 'image',
          attrs: {
            attachmentId: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11',
            width: 'full',
            caption: null,
          },
        },
      ],
    };
    setup({
      content: image,
      errorTitle: 'Описание не открылось',
      labels: { ...LABELS, imageMissing: 'Картинка удалена' },
    });
    expect(await screen.findByRole('img', { name: 'Картинка удалена' })).toBeInTheDocument();
    expect(screen.queryByText('Описание не открылось')).toBeNull();
    expect(field()).toHaveAttribute('contenteditable', 'true');
  });
});

describe('RichTextEditor — tracker profile: keys and length', () => {
  it('submits on ⌘↵ and Ctrl+↵ instead of a line break', async () => {
    const onSubmit = vi.fn();
    const { user, onChange } = setup({ onSubmit });
    await user.click(field());
    await user.keyboard('{Meta>}{Enter}{/Meta}');
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps ⌘↵ a line break without onSubmit', async () => {
    const { user, onChange } = setup();
    await user.click(field());
    await user.keyboard('{Meta>}{Enter}{/Meta}');
    expect(JSON.stringify(onChange.mock.calls.at(-1)?.[0])).toContain('"hardBreak"');
  });

  it('reports the projection length on mount and after an edit', async () => {
    const onTextLength = vi.fn();
    const { user } = setup({
      onTextLength,
      content: {
        type: 'doc',
        content: [
          {
            type: 'taskList',
            content: [
              {
                type: 'taskItem',
                attrs: { checked: false },
                content: [{ type: 'paragraph', content: [{ type: 'text', text: 'я😀' }] }],
              },
            ],
          },
        ],
      },
    });
    // «[ ] я😀» — шесть кодовых точек: маркер пункта входит в лимит (решение 5).
    // TipTap зовёт `onCreate` после монтирования, следующим тиком.
    await waitFor(() => expect(onTextLength).toHaveBeenLastCalledWith(6));
    await user.click(field());
    await user.keyboard('!');
    expect(onTextLength).toHaveBeenLastCalledWith(7);
  });
});

describe('RichTextEditor — page suggest «[[»', () => {
  it('asks the consumer for pages after «[[» and inserts the chosen page', async () => {
    const onPageQuery = vi.fn();
    const { user, onChange } = setup({
      content: EMPTY,
      onPageQuery,
      pageOptions: [{ value: '128', label: 'Протокол встречи', hint: 'Разработка', meta: '128' }],
      resolvePage: (number) => (number === '128' ? { title: 'Протокол встречи' } : null),
    });
    await user.click(field());
    await user.keyboard('см. [[[[протокол в');
    expect(onPageQuery).toHaveBeenLastCalledWith('протокол в');
    const list = screen.getByRole('listbox', { name: 'Связать со страницей' });
    expect(within(list).getByRole('option', { name: /Протокол встречи/ })).toBeInTheDocument();

    await user.keyboard('{Enter}');
    expect(onPageQuery).toHaveBeenLastCalledWith(null);
    const doc = onChange.mock.calls.at(-1)?.[0] as RichTextDocument;
    expect(doc.content?.[0]?.content).toEqual([
      { type: 'text', text: 'см. ' },
      { type: 'pageRef', attrs: { number: '128' } },
      { type: 'text', text: ' ' },
    ]);
  });

  it('keeps «[[» as text without a consumer and inside code', async () => {
    const onPageQuery = vi.fn();
    const { user, onChange, unmount } = setup({ content: EMPTY });
    await user.click(field());
    await user.keyboard('[[[[вики');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(JSON.stringify(onChange.mock.calls.at(-1)?.[0])).toContain('[[вики');
    unmount();

    const code: RichTextDocument = {
      type: 'doc',
      content: [{ type: 'codeBlock', attrs: { language: null } }],
    };
    const second = setup({ content: code, onPageQuery });
    await second.user.click(field());
    await second.user.keyboard('[[[[x');
    expect(onPageQuery).not.toHaveBeenCalled();
  });
});

const editors: Editor[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

const trackerEditor = (
  content: JSONContent | null,
  knowsAttachment?: (id: string) => boolean,
): Editor => {
  const editor = new Editor({
    element: document.createElement('div'),
    extensions: createRichTextExtensions({
      profile: 'tracker',
      mention: { current: null },
      knowsAttachment,
    }),
    content,
    enableContentCheck: true,
  });
  editors.push(editor);
  return editor;
};

describe('tracker profile — paste (ADR-090, decision 7)', () => {
  const OWN = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c22';
  const paste = (html: string, content: JSONContent | null = null): RichTextJSON => {
    const editor = trackerEditor(content, (id) => id === OWN);
    // Каретка — в конце: выделенная первая картинка заменилась бы вставкой.
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    editor.view.pasteHTML(html);
    return editor.getJSON() as RichTextJSON;
  };

  it('keeps an image of this task', () => {
    const doc = paste(
      `<p>Схема:</p><figure data-attachment-id="${OWN}" data-width="small"><figcaption>Потоки</figcaption></figure>`,
    );
    expect(doc.content).toContainEqual({
      type: 'image',
      attrs: { attachmentId: OWN, width: 'small', caption: 'Потоки' },
    });
    expect(checkRichTextDocument(doc, { profile: 'tracker' })).toEqual([]);
  });

  it('keeps an image already in this document (a copy or a move)', () => {
    const id = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c33';
    const doc = paste(`<figure data-attachment-id="${id}" data-width="full"></figure>`, {
      type: 'doc',
      content: [
        { type: 'image', attrs: { attachmentId: id, width: 'full', caption: null } },
        { type: 'paragraph' },
      ],
    });
    expect(JSON.stringify(doc).match(/"image"/g)).toHaveLength(2);
  });

  it('drops an image inside a quote and keeps the quote valid', () => {
    const doc = paste(
      '<blockquote><figure data-attachment-id="0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11" data-width="full"></figure></blockquote>',
    );
    expect(JSON.stringify(doc)).not.toContain('"image"');
    expect(checkRichTextDocument(doc, { profile: 'tracker' })).toEqual([]);
  });

  it('drops an image from a wiki page and keeps its caption as text', () => {
    const doc = paste(
      '<p>Схема:</p><figure data-attachment-id="0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11" data-width="full"><figcaption>Потоки входа</figcaption></figure><p>дальше</p>',
    );
    expect(JSON.stringify(doc)).not.toContain('"image"');
    expect(JSON.stringify(doc)).toContain('Потоки входа');
    expect(checkRichTextDocument(doc, { profile: 'tracker' })).toEqual([]);
  });

  it('drops scripts, handlers and non-http links', () => {
    const doc = paste(
      '<p>до<script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:alert(3)">ссылка</a><a href="https://ok.example" onclick="alert(4)">да</a></p>',
    );
    const json = JSON.stringify(doc);
    expect(json).not.toMatch(/alert|script|onerror|onclick|javascript/);
    expect(json).toContain('ссылка');
    expect(json).toContain('"href":"https://ok.example"');
    expect(checkRichTextDocument(doc, { profile: 'tracker' })).toEqual([]);
  });
});

describe('tracker fixtures — the editor keeps them as they are', () => {
  const DIR = join(process.cwd(), 'src/editor/fixtures/tracker');
  const files = ['plain', 'projection'].flatMap((folder) =>
    readdirSync(join(DIR, folder))
      .filter((file) => file.endsWith('.json'))
      .map((file) => `${folder}/${file}`),
  );

  /** Порядок меток — как у ProseMirror: по месту метки в схеме. */
  const sortMarks = (node: JSONContent): JSONContent => ({
    ...node,
    ...(node.marks ? { marks: [...node.marks].sort((a, b) => a.type.localeCompare(b.type)) } : {}),
    ...(node.content ? { content: node.content.map(sortMarks) } : {}),
  });

  it.each(files)('%s survives getJSON(setContent(f))', (file) => {
    const { doc } = JSON.parse(readFileSync(join(DIR, file), 'utf8')) as { doc: JSONContent };
    expect(sortMarks(trackerEditor(doc).getJSON())).toEqual(sortMarks(doc));
  });
});
