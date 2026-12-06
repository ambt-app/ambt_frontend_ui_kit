import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Editor } from '@tiptap/core';
import { CellSelection } from '@tiptap/pm/tables';
import { EditorView } from '@tiptap/pm/view';
import { EditorContent } from '@tiptap/react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { checkRichTextDocument, type RichTextJSON } from '../../../core/RichText';
import { mergeRichTextLabels, RichTextContext } from '../context';
import { createRichTextExtensions } from '../extensions';
import type { RichTextDocument, RichTextEditorProps } from '../model/types';
import { RichTextEditor } from '../RichTextEditor';
import { CellMenu } from '../table/CellMenu';

/** Раскладки в jsdom нет: ProseMirror меряет каретку — пустые прямоугольники. */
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

const IMAGE = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c21';
const TEXT: RichTextDocument = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Схема' }] }],
};
const cell = (type: string, text: string) => ({
  type,
  attrs: { colspan: 1, rowspan: 1, colwidth: null },
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
});
const TABLE: RichTextDocument = {
  type: 'doc',
  content: [
    {
      type: 'table',
      content: [
        { type: 'tableRow', content: [cell('tableHeader', 'Сервис'), cell('tableHeader', 'Порт')] },
        { type: 'tableRow', content: [cell('tableCell', 'gateway'), cell('tableCell', '8080')] },
      ],
    },
    { type: 'paragraph', content: [{ type: 'text', text: 'После' }] },
  ],
};

const LABELS: RichTextEditorProps['labels'] = {
  actions: { image: 'Картинка' },
  imageUploading: 'Загрузка картинки',
  imageCancel: 'Отменить',
  imageFailed: 'Не загрузилась',
  imageRetry: 'Повторить',
  tableMenu: 'Действия с ячейкой',
  table: 'Таблица',
  tableRowBefore: 'Строка выше',
  tableRowDelete: 'Удалить строку',
  tableLocked: 'Таблицу можно изменить с компьютера',
};

const field = (): HTMLElement => screen.getByRole('textbox', { name: 'Текст страницы' });

const last = (onChange: ReturnType<typeof vi.fn>): RichTextDocument =>
  onChange.mock.calls.at(-1)?.[0] as RichTextDocument;

/** Загрузка, которой управляет тест: прогресс, ответ, отказ. */
const deferredUpload = () => {
  const calls: {
    file: File;
    signal: AbortSignal;
    progress: (percent: number) => void;
    resolve: (value: { attachmentId: string }) => void;
    reject: (error: Error) => void;
  }[] = [];
  const uploadImage: NonNullable<RichTextEditorProps['uploadImage']> = (file, options) =>
    new Promise((resolve, reject) => {
      calls.push({ file, signal: options.signal, progress: options.onProgress, resolve, reject });
    });
  return { calls, uploadImage };
};

const png = (name: string): File => new File(['png'], name, { type: 'image/png' });

const pickImage = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(field());
  await user.click(screen.getByRole('button', { name: 'Картинка' }));
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) {
    throw new Error('no file input');
  }
  await user.upload(input, png(name));
};

/**
 * Файл, брошенный в текст или вставленный из буфера, уходит во «Вложения»
 * (WK-10, AMBT-118); картинка при `uploadImage` — в текст, как прежде.
 */
describe('RichTextEditor (react) — dropped files (WK-10)', () => {
  const txt = (): File => new File(['notes'], 'dropped-in-text.txt', { type: 'text/plain' });
  const transfer = (files: File[]) => ({
    files: Object.assign(files, { item: (index: number) => files[index] ?? null }),
    types: ['Files'],
    getData: () => '',
  });

  it('hands pasted files that are not images to onDropFiles', () => {
    const onDropFiles = vi.fn();
    const onChange = vi.fn();
    render(
      <RichTextEditor
        content={TEXT}
        label="Текст страницы"
        presentation="panel"
        onDropFiles={onDropFiles}
        onChange={onChange}
      />,
    );
    const file = txt();

    fireEvent.paste(field(), { clipboardData: transfer([file]) });

    expect(onDropFiles).toHaveBeenCalledWith([file]);
    expect(onChange).not.toHaveBeenCalled();
  });

  // Ревью kit#152 (Cursor, раунд 1): узлом картинки — только растр (ADR-068, р. 8).
  it('sends SVG and HEIC to onDropFiles even with uploadImage', () => {
    const position = vi
      .spyOn(EditorView.prototype, 'posAtCoords')
      .mockReturnValue({ pos: 1, inside: -1 });
    const onDropFiles = vi.fn();
    const { calls, uploadImage } = deferredUpload();
    render(
      <RichTextEditor
        content={TEXT}
        label="Текст страницы"
        labels={LABELS}
        presentation="panel"
        uploadImage={uploadImage}
        onDropFiles={onDropFiles}
      />,
    );
    const svg = new File(['<svg/>'], 'схема.svg', { type: 'image/svg+xml' });
    const heic = new File(['heic'], 'фото.heic', { type: 'image/heic' });
    const webp = new File(['webp'], 'вход.webp', { type: 'image/webp' });

    fireEvent.drop(field(), { dataTransfer: transfer([svg, heic, webp]) });

    expect(onDropFiles).toHaveBeenCalledWith([svg, heic]);
    expect(calls.map(({ file: uploaded }) => uploaded)).toEqual([webp]);
    position.mockRestore();
  });

  it('asks the picker for raster images only', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const onDropFiles = vi.fn();
    const { calls, uploadImage } = deferredUpload();
    render(
      <RichTextEditor
        content={TEXT}
        label="Текст страницы"
        labels={LABELS}
        presentation="panel"
        uploadImage={uploadImage}
        onDropFiles={onDropFiles}
      />,
    );
    await user.click(field());
    await user.click(screen.getByRole('button', { name: 'Картинка' }));
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).toHaveAttribute('accept', 'image/png,image/jpeg,image/gif,image/webp');
    const svg = new File(['<svg/>'], 'схема.svg', { type: 'image/svg+xml' });
    await user.upload(input as HTMLInputElement, [svg, png('вход.png')]);
    expect(onDropFiles).toHaveBeenCalledWith([svg]);
    expect(calls.map(({ file }) => file.name)).toEqual(['вход.png']);
  });

  it('splits a drop: the image into the text, the rest to onDropFiles', () => {
    const position = vi
      .spyOn(EditorView.prototype, 'posAtCoords')
      .mockReturnValue({ pos: 1, inside: -1 });
    const onDropFiles = vi.fn();
    const { calls, uploadImage } = deferredUpload();
    render(
      <RichTextEditor
        content={TEXT}
        label="Текст страницы"
        labels={LABELS}
        presentation="panel"
        uploadImage={uploadImage}
        onDropFiles={onDropFiles}
      />,
    );
    const file = txt();
    const image = png('схема.png');

    fireEvent.drop(field(), { dataTransfer: transfer([file, image]) });

    expect(onDropFiles).toHaveBeenCalledWith([file]);
    expect(calls.map(({ file: uploaded }) => uploaded)).toEqual([image]);
    position.mockRestore();
  });

  // Фрагмент Word или Excel: HTML и его снимок картинкой — это вставка текста,
  // во «Вложения» ничего не уходит (ревью #112).
  it('leaves a paste with text to the editor', () => {
    const onDropFiles = vi.fn();
    const onChange = vi.fn();
    render(
      <RichTextEditor
        content={TEXT}
        label="Текст страницы"
        presentation="panel"
        onDropFiles={onDropFiles}
        onChange={onChange}
      />,
    );
    const files = [png('снимок.png')];
    const clipboardData = {
      files: Object.assign(files, { item: (index: number) => files[index] ?? null }),
      types: ['text/html', 'text/plain', 'Files'],
      getData: (type: string) =>
        type === 'text/html'
          ? '<p>Сервис · Порт</p>'
          : type === 'text/plain'
            ? 'Сервис · Порт'
            : '',
    };

    fireEvent.paste(field(), { clipboardData });

    expect(onDropFiles).not.toHaveBeenCalled();
    expect(JSON.stringify(last(onChange))).toContain('Сервис · Порт');
  });

  // Без `uploadImage` картинке в тексте не встать — она тоже идёт во «Вложения».
  it('sends images to onDropFiles when there is no uploadImage', () => {
    const onDropFiles = vi.fn();
    render(
      <RichTextEditor
        content={TEXT}
        label="Текст страницы"
        presentation="panel"
        onDropFiles={onDropFiles}
      />,
    );
    const image = png('схема.png');

    fireEvent.paste(field(), { clipboardData: transfer([image]) });

    expect(onDropFiles).toHaveBeenCalledWith([image]);
  });
});

describe('RichTextEditor (react) — images (WK-15)', () => {
  it('shows the upload in place and inserts the image once it is ready', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { calls, uploadImage } = deferredUpload();
    render(
      <RichTextEditor
        content={TEXT}
        label="Текст страницы"
        labels={LABELS}
        presentation="panel"
        uploadImage={uploadImage}
        onChange={onChange}
      />,
    );
    await pickImage(user, 'схема-потоков-v2.png');
    expect(calls).toHaveLength(1);
    expect(await screen.findByText('схема-потоков-v2.png')).toBeInTheDocument();
    act(() => calls[0]?.progress(64));
    expect(screen.getByRole('progressbar', { name: 'Загрузка картинки' })).toHaveAttribute(
      'aria-valuenow',
      '64',
    );
    expect(screen.getByText('64 %')).toBeInTheDocument();
    // Пока файл грузится, документ не меняется: узла картинки ещё нет.
    expect(onChange).not.toHaveBeenCalled();

    await act(async () => calls[0]?.resolve({ attachmentId: IMAGE }));
    await waitFor(() => expect(screen.queryByText('схема-потоков-v2.png')).toBeNull());
    // Картинка встаёт блоком после абзаца с кареткой.
    expect(last(onChange).content).toEqual([
      TEXT.content?.[0],
      { type: 'image', attrs: { attachmentId: IMAGE, width: 'full', caption: null } },
    ]);
  });

  it('offers «Retry» after a failure and cancels on «Cancel»', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { calls, uploadImage } = deferredUpload();
    render(
      <RichTextEditor
        content={TEXT}
        label="Текст страницы"
        labels={LABELS}
        presentation="panel"
        uploadImage={uploadImage}
        onChange={onChange}
      />,
    );
    await pickImage(user, 'большая.png');
    await act(async () => calls[0]?.reject(new Error('413')));
    expect(await screen.findByRole('alert')).toHaveTextContent('Не загрузилась');

    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(calls).toHaveLength(2);
    expect(screen.queryByRole('alert')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Отменить' }));
    expect(calls[1]?.signal.aborted).toBe(true);
    expect(screen.queryByText('большая.png')).toBeNull();
    await act(async () => calls[1]?.resolve({ attachmentId: IMAGE }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('RichTextEditor (react) — image caption (WK-15.3)', () => {
  // `type="text"` срезает только переводы строки — остальное отсекает редактор,
  // иначе следующее открытие отвергло бы документ.
  it('keeps only what the whitelist accepts in the caption', async () => {
    const editor = new Editor({
      extensions: createRichTextExtensions({ mention: { current: null } }),
      content: {
        type: 'doc',
        content: [{ type: 'image', attrs: { attachmentId: IMAGE, width: 'full', caption: null } }],
      },
    });
    const labels = mergeRichTextLabels({ imageCaption: 'Подпись' });
    render(
      <RichTextContext.Provider
        value={{ labels, resolveImage: () => ({ src: '/a/schema.png', name: 'схема.png' }) }}
      >
        <EditorContent editor={editor} />
      </RichTextContext.Provider>,
    );
    act(() => {
      editor.commands.setNodeSelection(0);
    });
    const input = await screen.findByRole('textbox', { name: 'Подпись' });
    fireEvent.change(input, { target: { value: 'a\tb\u2028c\u2029d\uFEFF\u0007e' } });
    expect(editor.getJSON().content?.[0]?.attrs?.caption).toBe('a bcde');
    expect(checkRichTextDocument(editor.getJSON() as RichTextJSON)).toEqual([]);

    fireEvent.change(input, { target: { value: '\uFEFF' } });
    expect(editor.getJSON().content?.[0]?.attrs?.caption).toBeNull();
    editor.destroy();
  });
});

describe('RichTextEditor (react) — table cell menu (WK-15.6)', () => {
  const rows = (doc: RichTextDocument) =>
    doc.content?.[0]?.content?.map((row) =>
      row.content?.map((one) => `${one.type}:${one.content?.[0]?.content?.[0]?.text ?? ''}`),
    );

  // Меню — поверх редактора без компонента: каретку в ячейку ставит команда,
  // а не щелчок (без раскладки jsdom щелчок и фокус сбивают выделение).
  it('keeps the first row as headers whatever the command does', async () => {
    const user = userEvent.setup();
    const element = document.createElement('div');
    document.body.append(element);
    const editor = new Editor({
      element,
      extensions: createRichTextExtensions({ mention: { current: null } }),
      content: TABLE,
    });
    editor.commands.setTextSelection(4);
    const root = { current: element };
    render(<CellMenu editor={editor} labels={mergeRichTextLabels(LABELS)} root={root} />);

    fireEvent.click(screen.getByRole('button', { name: 'Действия с ячейкой' }));
    const menu = await screen.findByRole('menu', { name: 'Таблица' });
    await user.click(within(menu).getByRole('menuitem', { name: 'Строка выше' }));
    expect(rows(editor.getJSON())).toEqual([
      ['tableHeader:', 'tableHeader:'],
      ['tableCell:Сервис', 'tableCell:Порт'],
      ['tableCell:gateway', 'tableCell:8080'],
    ]);

    editor.commands.setTextSelection(4);
    fireEvent.click(await screen.findByRole('button', { name: 'Действия с ячейкой' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Удалить строку' }));
    expect(rows(editor.getJSON())).toEqual([
      ['tableHeader:Сервис', 'tableHeader:Порт'],
      ['tableCell:gateway', 'tableCell:8080'],
    ]);
    editor.destroy();
    element.remove();
  });

  // Tab в ячейке забирает переход по ячейкам — меню открывает сочетание
  // контекстного меню, Esc возвращает каретку в ту же ячейку.
  it('opens the cell menu from the keyboard and gives the caret back', async () => {
    const element = document.createElement('div');
    document.body.append(element);
    const opener: { current: (() => boolean) | null } = { current: null };
    const editor = new Editor({
      element,
      extensions: createRichTextExtensions({ mention: { current: null }, cellMenu: opener }),
      content: TABLE,
    });
    editor.commands.setTextSelection(4);
    render(
      <CellMenu
        editor={editor}
        labels={mergeRichTextLabels(LABELS)}
        root={{ current: element }}
        opener={opener}
      />,
    );
    expect(screen.getByRole('button', { name: 'Действия с ячейкой' })).toHaveAttribute(
      'aria-keyshortcuts',
      'Shift+F10 Control+Alt+Enter',
    );

    for (const keys of [
      { key: 'F10', shiftKey: true },
      { key: 'Enter', ctrlKey: true, altKey: true },
    ]) {
      fireEvent.keyDown(editor.view.dom, keys);
      const menu = await screen.findByRole('menu', { name: 'Таблица' });
      await waitFor(() => expect(menu).toContainElement(document.activeElement as HTMLElement));
      fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('menu', { name: 'Таблица' })).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(editor.view.dom));
      expect(editor.state.selection.from).toBe(4);
    }

    // Каретка вне таблицы — сочетание не занято, меню нет.
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    fireEvent.keyDown(editor.view.dom, { key: 'F10', shiftKey: true });
    expect(screen.queryByRole('menu', { name: 'Таблица' })).toBeNull();
    editor.destroy();
    element.remove();
  });

  it('removes the table with its last row or column', async () => {
    const user = userEvent.setup();
    const element = document.createElement('div');
    document.body.append(element);
    const editor = new Editor({
      element,
      extensions: createRichTextExtensions({ mention: { current: null } }),
      content: {
        type: 'doc',
        content: [
          {
            type: 'table',
            content: [
              { type: 'tableRow', content: [cell('tableHeader', 'A'), cell('tableHeader', 'B')] },
            ],
          },
          { type: 'paragraph', content: [{ type: 'text', text: 'После' }] },
        ],
      },
    });
    editor.commands.setTextSelection(4);
    render(
      <CellMenu editor={editor} labels={mergeRichTextLabels(LABELS)} root={{ current: element }} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Действия с ячейкой' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Удалить строку' }));
    expect(editor.getJSON().content?.map((node) => node.type)).toEqual(['paragraph']);
    editor.destroy();
    element.remove();
  });

  it('removes the table when the cell selection covers every row or every column', async () => {
    const user = userEvent.setup();
    const labels = mergeRichTextLabels({ ...LABELS, tableColumnDelete: 'Удалить столбец' });
    // Ячейки по порядку: «Сервис», «Порт», «gateway», «8080».
    for (const [item, from, to] of [
      ['Удалить строку', 0, 2],
      ['Удалить столбец', 2, 3],
    ] as const) {
      const element = document.createElement('div');
      document.body.append(element);
      const editor = new Editor({
        element,
        extensions: createRichTextExtensions({ mention: { current: null } }),
        content: TABLE,
      });
      const cells: number[] = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') {
          cells.push(pos);
        }
      });
      editor.view.dispatch(
        editor.state.tr.setSelection(
          CellSelection.create(editor.state.doc, cells[from] as number, cells[to] as number),
        ),
      );
      const view = render(<CellMenu editor={editor} labels={labels} root={{ current: element }} />);
      fireEvent.click(screen.getByRole('button', { name: 'Действия с ячейкой' }));
      await user.click(await screen.findByRole('menuitem', { name: item }));
      expect(editor.getJSON().content?.map((node) => node.type)).toEqual(['paragraph']);
      view.unmount();
      editor.destroy();
      element.remove();
    }
  });

  // Замок на 375 отклоняет правку внутри таблицы, но не вставку на её границе:
  // Enter в промежутке перед таблицей ставит абзац над ней.
  it('locks edits inside the table but not on its boundary', () => {
    const element = document.createElement('div');
    document.body.append(element);
    const editor = new Editor({
      element,
      extensions: createRichTextExtensions({
        mention: { current: null },
        tableLock: { current: 'Таблицу можно изменить с компьютера' },
      }),
      content: TABLE,
    });
    editor.view.dispatch(editor.state.tr.insertText('x', 4));
    expect(editor.getJSON().content?.map((node) => node.type)).toEqual(['table', 'paragraph']);
    expect(editor.getText()).not.toContain('x');

    editor.view.dispatch(editor.state.tr.insert(0, editor.schema.node('paragraph')));
    expect(editor.getJSON().content?.map((node) => node.type)).toEqual([
      'paragraph',
      'table',
      'paragraph',
    ]);
    editor.destroy();
    element.remove();
  });

  it('reads the table at 375 and says where to change it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <RichTextEditor
        content={TABLE}
        label="Текст страницы"
        labels={LABELS}
        presentation="sheet"
        onChange={onChange}
      />,
    );
    expect(await screen.findByText('Таблицу можно изменить с компьютера')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Действия с ячейкой' })).toBeNull();
    act(() => field().focus());
    // Жирный по таблице (шаг метки без карты позиций) и замена всего документа
    // вместе с таблицей — отклоняются.
    await user.keyboard('{Control>}a{/Control}{Control>}b{/Control}');
    await user.keyboard('y');
    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveTextContent('gateway');
  });
});
