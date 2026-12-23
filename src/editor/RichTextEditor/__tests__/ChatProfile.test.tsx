import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Editor } from '@tiptap/core';
import { afterAll, afterEach, beforeAll, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { checkRichTextDocument, type RichTextJSON } from '../../../core/RichText';
import { createRichTextExtensions } from '../extensions';
import type { RichTextDocument, RichTextEditorProps, RichTextLabels } from '../model/types';
import { RichTextEditor } from '../RichTextEditor';

/**
 * Строка набора чата (K-64; ADR-099, решение 2; CH-4.10.5…4.10.23): профиль `chat`, ↵ отправляет,
 * ⇧↵ — строка, панелька над выделением, на 375 панель всегда видна, «?» и ⌘/ — справка.
 */

/** Раскладки в jsdom нет: у каретки и выделения — один прямоугольник, чтобы панельке было где встать. */
const layout = {
  rects: Range.prototype.getClientRects,
  rect: Range.prototype.getBoundingClientRect,
  point: document.elementFromPoint,
};
const RECT = {
  left: 100,
  right: 180,
  top: 300,
  bottom: 320,
  width: 80,
  height: 20,
  x: 100,
  y: 300,
};
beforeAll(() => {
  Range.prototype.getClientRects = () =>
    Object.assign([RECT as DOMRect], { item: () => RECT }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => RECT as DOMRect;
  document.elementFromPoint = () => null;
});
afterAll(() => {
  Range.prototype.getClientRects = layout.rects;
  Range.prototype.getBoundingClientRect = layout.rect;
  document.elementFromPoint = layout.point;
});

const EMPTY: RichTextDocument = { type: 'doc', content: [{ type: 'paragraph' }] };
const TEXT: RichTextDocument = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Релиз завтра' }] }],
};
const LIST: RichTextDocument = {
  type: 'doc',
  content: [
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'раз' }] }],
        },
      ],
    },
  ],
};
const LABELS: RichTextEditorProps['labels'] = {
  toolbar: 'Оформление текста',
  formattingHelp: 'Справка по форматированию · ⌘/',
  actions: {
    bold: 'Жирный',
    italic: 'Курсив',
    strike: 'Зачёркнутый',
    code: 'Код в строке',
    link: 'Ссылка',
    blockquote: 'Цитата',
    bulletList: 'Маркированный список',
    orderedList: 'Нумерованный список',
  },
};

const field = (): HTMLElement => screen.getByRole('textbox', { name: 'Сообщение' });

const setup = (props: Partial<RichTextEditorProps> = {}) => {
  const onSubmit = vi.fn();
  const onHelp = vi.fn();
  const view = render(
    <RichTextEditor
      content={EMPTY}
      label="Сообщение"
      profile="chat"
      labels={LABELS}
      onSubmit={onSubmit}
      onHelp={onHelp}
      {...props}
    />,
  );
  return { ...view, onSubmit, onHelp };
};

/** Выделить весь текст поля и сообщить об этом ProseMirror. */
const selectAll = async (): Promise<void> => {
  const target = field();
  act(() => target.focus());
  const range = document.createRange();
  range.selectNodeContents(target.querySelector('p') as HTMLElement);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
  await act(async () => {
    document.dispatchEvent(new Event('selectionchange'));
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
};

describe('RichTextEditor — chat profile: schema', () => {
  const editors: Editor[] = [];
  afterEach(() => {
    for (const editor of editors.splice(0)) {
      editor.destroy();
    }
  });

  it('keeps the extension order of wiki and tracker as it was before the chat profile', () => {
    for (const profile of ['wiki', 'tracker'] as const) {
      const names = createRichTextExtensions({ profile, mention: { current: null } }).map(
        (extension) => extension.name,
      );
      const order = ['heading', 'orderedList', 'taskList', 'taskItem', 'link', 'tableKit'].map(
        (name) => names.indexOf(name),
      );
      expect(order.every((index) => index >= 0)).toBe(true);
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
  });

  it('keeps paragraphs, lists, a quote, code and chips, and nothing else', () => {
    const editor = new Editor({
      element: document.createElement('div'),
      extensions: createRichTextExtensions({ profile: 'chat', mention: { current: null } }),
    });
    editors.push(editor);
    const names = Object.keys(editor.schema.nodes);

    expect(names).toEqual(
      expect.arrayContaining([
        'paragraph',
        'bulletList',
        'orderedList',
        'listItem',
        'blockquote',
        'codeBlock',
        'hardBreak',
        'mention',
        'taskRef',
        'pageRef',
        'messageRef',
        'departmentMention',
        'channelMention',
      ]),
    );
    for (const absent of [
      'heading',
      'taskList',
      'taskItem',
      'table',
      'tableRow',
      'image',
      'horizontalRule',
    ]) {
      expect(names).not.toContain(absent);
    }
  });

  /** Набор как у браузера: знак сначала предлагается `handleTextInput` (там живут правила ввода). */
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

  const typed = (text: string): RichTextJSON => {
    const editor = new Editor({
      element: document.createElement('div'),
      extensions: createRichTextExtensions({ profile: 'chat', mention: { current: null } }),
      content: { type: 'doc', content: [{ type: 'paragraph' }] },
    });
    editors.push(editor);
    editor.commands.focus('end');
    type(editor, text);
    return editor.getJSON() as RichTextJSON;
  };

  it('turns the shortcuts of lists, a quote and code into blocks', () => {
    expect(typed('- ').content?.[0]?.type).toBe('bulletList');
    expect(typed('1. ').content?.[0]?.type).toBe('orderedList');
    expect(typed('> ').content?.[0]?.type).toBe('blockquote');
    expect(typed('``` ').content?.[0]?.type).toBe('codeBlock');
  });

  it('leaves the shortcuts of a heading, a checklist and a rule as text', () => {
    for (const text of ['# ', '## ', '[] ', '--- ']) {
      const doc = typed(text);
      expect(doc.content?.[0]?.type).toBe('paragraph');
      expect(checkRichTextDocument(doc, { profile: 'chat' })).toEqual([]);
    }
    expect(typed('# ').content?.[0]?.content?.[0]?.text).toBe('# ');
  });
});

describe('RichTextEditor — chat profile: keys', () => {
  it('submits on Enter and keeps Shift+Enter as a new line', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup({ content: TEXT });
    act(() => field().focus());

    await user.keyboard('{Shift>}{Enter}{/Shift}');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(field().querySelector('br, p + p')).not.toBeNull();

    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('submits on Mod+Enter too', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup({ content: TEXT });
    act(() => field().focus());

    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('leaves Enter to a list item and submits it with Mod+Enter', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup({ content: LIST });
    act(() => field().focus());
    // Каретка — в конце единственного пункта.
    const last = field().querySelector('li p') as HTMLElement;
    const range = document.createRange();
    range.selectNodeContents(last);
    range.collapse(false);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
    await act(async () => {
      document.dispatchEvent(new Event('selectionchange'));
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    await user.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(field().querySelectorAll('li')).toHaveLength(2);

    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('does not submit while an IME composes', () => {
    const { onSubmit } = setup({ content: TEXT });
    act(() => field().focus());

    fireEvent.keyDown(field(), { key: 'Enter', isComposing: true });
    fireEvent.keyDown(field(), { key: 'Enter', keyCode: 229 });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not submit on Enter in the other profiles', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <RichTextEditor content={TEXT} label="Сообщение" profile="tracker" onSubmit={onSubmit} />,
    );
    act(() => field().focus());

    await user.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('asks for the help with Mod+/ and closes an open one with Esc', () => {
    const { onHelp, rerender } = setup({ content: TEXT });
    act(() => field().focus());

    fireEvent.keyDown(field(), { key: '/', ctrlKey: true });
    expect(onHelp).toHaveBeenLastCalledWith(true);

    rerender(
      <RichTextEditor
        content={TEXT}
        label="Сообщение"
        profile="chat"
        labels={LABELS}
        helpOpen
        onHelp={onHelp}
      />,
    );
    fireEvent.keyDown(field(), { key: '/', metaKey: true });
    expect(onHelp).toHaveBeenLastCalledWith(false);
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(onHelp).toHaveBeenCalledTimes(3);
    expect(onHelp).toHaveBeenLastCalledWith(false);
  });

  it('leaves Esc and Mod+/ alone when nothing is open or no one listens', () => {
    const { onHelp } = setup({ content: TEXT });
    act(() => field().focus());
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(onHelp).not.toHaveBeenCalled();

    const none = render(<RichTextEditor content={TEXT} label="Сообщение 2" profile="chat" />);
    const second = none.getByRole('textbox', { name: 'Сообщение 2' });
    expect(fireEvent.keyDown(second, { key: '/', ctrlKey: true })).toBe(true);
  });
});

describe('RichTextEditor — chat profile: toolbar', () => {
  it('shows no toolbar until there is a selection, then floats it with the chat set and "?"', async () => {
    const { onHelp } = setup({ content: TEXT });
    expect(screen.queryByRole('toolbar')).toBeNull();

    await selectAll();
    const bar = await screen.findByRole('toolbar', { name: 'Оформление текста' });
    const names = within(bar)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'));
    expect(names).toEqual([
      'Жирный',
      'Курсив',
      'Зачёркнутый',
      'Код в строке',
      'Ссылка',
      'Цитата',
      'Маркированный список',
      'Нумерованный список',
      'Справка по форматированию · ⌘/',
    ]);
    expect(within(bar).queryByRole('button', { name: /Стиль текста|Text style/ })).toBeNull();

    fireEvent.click(within(bar).getByRole('button', { name: /Справка/ }));
    expect(onHelp).toHaveBeenCalledWith(true);
  });

  it('keeps the floating toolbar at the visible part of a scrolled field', async () => {
    setup({ content: TEXT });
    // Поле видно с 400 до 584, а выделение (RECT: 300…320) прокручено выше него.
    vi.spyOn(field(), 'getBoundingClientRect').mockReturnValue(new DOMRect(40, 400, 560, 184));

    await selectAll();
    const bar = await screen.findByRole('toolbar', { name: 'Оформление текста' });

    // Над верхним краем поля, а не над невидимым началом текста (300 − 8 = 292).
    await waitFor(() => expect(bar.parentElement?.style.top).toBe('392px'));
  });

  it('keeps the link window anchor inside a scrolled field', async () => {
    setup({ content: TEXT });
    const box = new DOMRect(40, 400, 560, 184);
    vi.spyOn(field(), 'getBoundingClientRect').mockReturnValue(box);
    vi.spyOn(
      field().closest('.ambt-rich-text') as HTMLElement,
      'getBoundingClientRect',
    ).mockReturnValue(box);

    await selectAll();
    const bar = await screen.findByRole('toolbar', { name: 'Оформление текста' });
    fireEvent.click(within(bar).getByRole('button', { name: 'Ссылка' }));

    // Выделение выше поля (300…320) прижато к его верху: якорь у верхней границы, а не на −100.
    const anchor = document.querySelector('.ambt-rich-text__link-anchor') as HTMLElement;
    expect(anchor.style.top).toBe('0px');
  });

  it('marks "?" pressed while the help is open and closes it on a second press', async () => {
    const { onHelp } = setup({ content: TEXT, helpOpen: true });
    await selectAll();

    const help = await screen.findByRole('button', { name: /Справка/ });
    expect(help).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(help);
    expect(onHelp).toHaveBeenCalledWith(false);
  });

  it('has no "?" without a listener', async () => {
    setup({ content: TEXT, onHelp: undefined });
    await selectAll();

    await screen.findByRole('toolbar');
    expect(screen.queryByRole('button', { name: /Справка/ })).toBeNull();
  });

  it('keeps the toolbar on 375 always, without the ordered list and separators', () => {
    setup({ content: EMPTY, presentation: 'sheet' });

    const bar = screen.getByRole('toolbar', { name: 'Оформление текста' });
    const names = within(bar)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'));
    expect(names).toEqual([
      'Жирный',
      'Курсив',
      'Зачёркнутый',
      'Код в строке',
      'Ссылка',
      'Цитата',
      'Маркированный список',
      'Справка по форматированию · ⌘/',
    ]);
    expect(
      bar.querySelectorAll('[aria-hidden="true"].ambt-rich-text__tool-separator'),
    ).toHaveLength(0);
  });

  it('does not pin the toolbar over the keyboard on 375', async () => {
    const { container } = setup({ content: TEXT, presentation: 'sheet' });
    act(() => field().focus());

    await waitFor(() => expect(screen.getByRole('toolbar')).toBeInTheDocument());
    expect(container.querySelector('.ambt-rich-text--docked')).toBeNull();
    expect(container.querySelector('.ambt-rich-text__toolbar-dock')).toBeNull();
  });

  it('puts the chat class on the field, but not on a read-only one, which has no toolbar', () => {
    const edit = setup({ content: TEXT });
    expect(edit.container.querySelector('.ambt-rich-text--chat')).not.toBeNull();
    edit.unmount();

    const { container } = setup({ content: TEXT, editable: false });
    // Показ не прокручивается и не режется по высоте (CH-4.10: лента показывает сообщение целиком).
    expect(container.querySelector('.ambt-rich-text--chat')).toBeNull();
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  // AMBT-635, CH-4.5.2: больше предела потребителя — рамка --err и aria-invalid; только чат в правке.
  it('marks the chat field over the limit, and only that one', () => {
    const normal = setup({ content: TEXT });
    expect(normal.container.querySelector('.ambt-rich-text--over-limit')).toBeNull();
    expect(field()).not.toHaveAttribute('aria-invalid');
    normal.unmount();

    const over = setup({ content: TEXT, overLimit: true });
    expect(over.container.querySelector('.ambt-rich-text--over-limit')).not.toBeNull();
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    over.unmount();

    const tracker = setup({ content: TEXT, profile: 'tracker', overLimit: true });
    expect(tracker.container.querySelector('.ambt-rich-text--over-limit')).toBeNull();
    expect(field()).not.toHaveAttribute('aria-invalid');
    tracker.unmount();

    const readOnly = setup({ content: TEXT, editable: false, overLimit: true });
    expect(readOnly.container.querySelector('.ambt-rich-text--over-limit')).toBeNull();
    // Просмотр не помечается как неверный: атрибут — как класс, только у правки (ревью m5).
    expect(field()).not.toHaveAttribute('aria-invalid');
  });

  it('narrows the chat field only while the counter is shown, and only the editable chat one', () => {
    const plain = setup({ content: TEXT });
    expect(plain.container.querySelector('.ambt-rich-text--counter')).toBeNull();
    plain.unmount();

    const counter = setup({ content: TEXT, counterShown: true });
    expect(counter.container.querySelector('.ambt-rich-text--counter')).not.toBeNull();
    counter.unmount();

    const tracker = setup({ content: TEXT, profile: 'tracker', counterShown: true });
    expect(tracker.container.querySelector('.ambt-rich-text--counter')).toBeNull();
  });

  // CH-4.10.x `fmBar`: на 375 панель — строка потребителя над рядом «скрепка | поле | отправить»,
  // а не зажата в ширину поля (AMBT-635). Не задано — в корне, как прежде.
  describe('toolbarContainer on 375', () => {
    it('keeps the toolbar over the field without a container', () => {
      const { container } = setup({ content: TEXT, presentation: 'sheet' });

      expect(within(container).getByRole('toolbar')).toBeInTheDocument();
    });

    it('puts the toolbar into the consumer node, out of the editor root', () => {
      const bar = document.createElement('div');
      document.body.append(bar);
      const { container } = setup({ content: TEXT, presentation: 'sheet', toolbarContainer: bar });

      expect(within(bar).getByRole('toolbar')).toBeInTheDocument();
      expect(within(container).queryByRole('toolbar')).toBeNull();
      expect(within(bar).getByRole('toolbar')).toHaveClass('ambt-rich-text__toolbar--chat');
      bar.remove();
    });

    it('waits for a container that is not mounted yet: no toolbar until it arrives', () => {
      const bar = document.createElement('div');
      document.body.append(bar);
      const { container, rerender } = setup({
        content: TEXT,
        presentation: 'sheet',
        toolbarContainer: null,
      });
      expect(screen.queryByRole('toolbar')).toBeNull();

      rerender(
        <RichTextEditor
          content={EMPTY}
          label="Сообщение"
          profile="chat"
          labels={LABELS}
          presentation="sheet"
          toolbarContainer={bar}
        />,
      );

      expect(within(bar).getByRole('toolbar')).toBeInTheDocument();
      expect(within(container).queryByRole('toolbar')).toBeNull();
      bar.remove();
    });

    it('keeps the focus of the editor while the toolbar is outside of it', async () => {
      const bar = document.createElement('div');
      document.body.append(bar);
      setup({ content: TEXT, presentation: 'sheet', toolbarContainer: bar });

      await selectAll();
      await userEvent.click(within(bar).getByRole('button', { name: 'Жирный' }));

      // Кнопка вынесенной панели не уводит фокус и действует на выделение поля.
      await waitFor(() => expect(field().querySelector('strong')).not.toBeNull());
      expect(document.activeElement).toBe(field());
      bar.remove();
    });
  });

  it('falls back to the default help label when the dictionary has none', async () => {
    setup({ content: TEXT, labels: { formattingHelp: undefined } });
    await selectAll();

    expect(await screen.findByRole('button', { name: 'Formatting help · ⌘/' })).toBeInTheDocument();
  });

  it('keeps the label dictionary assignable without the help label', () => {
    // Миноры кита не ломают потребителя, который аннотирует свой словарь типом RichTextLabels.
    expectTypeOf<Omit<RichTextLabels, 'formattingHelp'>>().toExtend<RichTextLabels>();
  });
});
