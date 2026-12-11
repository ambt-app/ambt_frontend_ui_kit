import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { richTextClassNames } from '../../../core/RichText';
import type { RichTextDocument, RichTextEditorProps } from '../model/types';
import { RichTextEditor } from '../RichTextEditor';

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

const DOC: RichTextDocument = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Сервисы' }] }],
};
const EMPTY: RichTextDocument = { type: 'doc', content: [{ type: 'paragraph' }] };

const LABELS: RichTextEditorProps['labels'] = {
  toolbar: 'Оформление текста',
  textStyle: 'Стиль текста',
  textStyles: { paragraph: 'Абзац', heading1: 'Заголовок 1' },
  actions: { bold: 'Жирный', link: 'Ссылка', table: 'Таблица', image: 'Картинка' },
  blocksTitle: 'Блоки',
  blocks: { heading1: 'Заголовок 1', heading2: 'Заголовок 2', heading3: 'Заголовок 3' },
  blocksEmpty: 'Нет такого блока',
  placeholder: 'Введите «/», чтобы выбрать блок',
  link: 'Ссылка',
  linkAddress: 'Адрес',
  linkApply: 'Применить',
  linkRemove: 'Убрать ссылку',
  linkErrorScheme: 'Адрес должен начинаться с http:// или https://',
  linkErrorInvisible: 'В адресе пробел или невидимый символ',
  hintLead: 'Быстрее с клавиатуры:',
  hintHide: 'Скрыть',
};

const field = (): HTMLElement => screen.getByRole('textbox', { name: 'Текст страницы' });
const last = (onChange: ReturnType<typeof vi.fn>): string =>
  JSON.stringify(onChange.mock.calls.at(-1)?.[0]);

const setup = (props: Partial<RichTextEditorProps> = {}) => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(
    <RichTextEditor
      content={DOC}
      label="Текст страницы"
      labels={LABELS}
      presentation="panel"
      onChange={onChange}
      {...props}
    />,
  );
  return { user, onChange };
};

describe('RichTextEditor (react) — toolbar K-23', () => {
  it('shows the full toolbar in editing and none in reading', () => {
    const { unmount } = render(
      <RichTextEditor content={DOC} label="Текст страницы" labels={LABELS} editable={false} />,
    );
    expect(screen.queryByRole('toolbar')).toBeNull();
    unmount();

    setup();
    const toolbar = screen.getByRole('toolbar', { name: 'Оформление текста' });
    expect(
      within(toolbar).getByRole('button', { name: 'Стиль текста: Абзац' }),
    ).toBeInTheDocument();
    expect(within(toolbar).getByRole('button', { name: 'Таблица' })).toBeInTheDocument();
    // Без загрузки у потребителя «Картинки» нет.
    expect(within(toolbar).queryByRole('button', { name: 'Картинка' })).toBeNull();
  });

  it('keeps one Tab stop and walks the buttons with arrows', async () => {
    const { user } = setup();
    const style = screen.getByRole('button', { name: 'Стиль текста: Абзац' });
    expect(style).toHaveAttribute('tabindex', '0');
    style.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Жирный' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(
      screen
        .getAllByRole('button')
        .filter((button) => button.dataset.tool !== undefined)
        .at(-1),
    ).toHaveFocus();
  });

  // Панель короче без перемонтирования: потребитель убрал «Файл».
  it('keeps exactly one Tab stop when the toolbar gets shorter', async () => {
    const user = userEvent.setup();
    const props = {
      content: DOC,
      label: 'Текст страницы',
      labels: { ...LABELS, actions: { ...LABELS?.actions, file: 'Файл' } },
      presentation: 'panel' as const,
    };
    const { rerender } = render(<RichTextEditor {...props} onAttachFile={() => undefined} />);
    screen.getByRole('button', { name: 'Стиль текста: Абзац' }).focus();
    // ← со стиля текста — на последнюю кнопку, «Файл».
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('button', { name: 'Файл' })).toHaveFocus();
    rerender(<RichTextEditor {...props} />);
    const stops = within(screen.getByRole('toolbar'))
      .getAllByRole('button')
      .filter((button) => button.getAttribute('tabindex') === '0');
    expect(stops).toHaveLength(1);
  });

  it('toggles a mark on the selection and shows it pressed', async () => {
    const { user, onChange } = setup();
    await user.click(field());
    await user.keyboard('{Control>}a{/Control}');
    await user.click(screen.getByRole('button', { name: 'Жирный' }));
    expect(screen.getByRole('button', { name: 'Жирный' })).toHaveAttribute('aria-pressed', 'true');
    expect(last(onChange)).toContain('"marks":[{"type":"bold"}]');
  });

  it('changes the text style from the menu', async () => {
    const { user, onChange } = setup();
    await user.click(field());
    await user.click(screen.getByRole('button', { name: 'Стиль текста: Абзац' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Заголовок 1' }));
    expect(last(onChange)).toContain('"type":"heading","attrs":{"level":1}');
    expect(screen.getByRole('button', { name: 'Стиль текста: Заголовок 1' })).toBeInTheDocument();
  });

  it('inserts a 3×3 table with a header row', async () => {
    const { user, onChange } = setup();
    await user.click(field());
    await user.click(screen.getByRole('button', { name: 'Таблица' }));
    const doc = JSON.parse(last(onChange)) as RichTextDocument;
    const table = doc.content?.find((node) => node.type === 'table');
    expect(table?.content).toHaveLength(3);
    expect(table?.content?.[0]?.content?.map((cell) => cell.type)).toEqual([
      'tableHeader',
      'tableHeader',
      'tableHeader',
    ]);
  });

  it('offers the short toolbar at 375', () => {
    setup({
      presentation: 'sheet',
      uploadImage: async () => ({ attachmentId: '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c21' }),
    });
    const toolbar = screen.getByRole('toolbar');
    expect(within(toolbar).queryByRole('button', { name: /Стиль текста/ })).toBeNull();
    expect(within(toolbar).queryByRole('button', { name: 'Таблица' })).toBeNull();
    expect(within(toolbar).queryByRole('button', { name: 'Картинка' })).toBeNull();
    expect(within(toolbar).getByRole('button', { name: 'Ссылка' })).toBeInTheDocument();
  });

  // iOS: окно раскладки с клавиатурой не сжимается — место под панелью и
  // клавиатурой держит сам редактор.
  it('keeps the text clear of the keyboard and the short toolbar at 375', async () => {
    vi.stubGlobal('visualViewport', {
      height: 400,
      offsetTop: 0,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
    vi.stubGlobal('innerHeight', 700);
    try {
      const { user } = setup({ presentation: 'sheet' });
      await user.click(field());
      const toolbar = screen.getByRole('toolbar');
      expect(toolbar.parentElement).toHaveClass(richTextClassNames.toolbarDock);
      expect(toolbar.parentElement).toHaveStyle({ bottom: '300px' });
      expect(field().closest('.ambt-rich-text')).toHaveClass(richTextClassNames.rootDocked);
      expect(field().closest('.ambt-rich-text')).toHaveStyle({ paddingBottom: '348px' });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // AMBT-319: без экранной клавиатуры (узкое окно на компьютере) панель, прижатая
  // к низу окна, ложилась на подвал шторки и «Новой задачи» и закрывала
  // «Сохранить» и «Создать». Здесь она в потоке над полем, как на кадре TaskText
  // `field`, и места снизу не держит.
  it('keeps the short toolbar in flow above the field without a keyboard at 375', async () => {
    const { user } = setup({ presentation: 'sheet' });
    await user.click(field());
    const toolbar = screen.getByRole('toolbar');
    const bar = toolbar.parentElement as HTMLElement;
    const root = field().closest('.ambt-rich-text') as HTMLElement;

    expect(toolbar).toHaveClass(richTextClassNames.toolbarCompact);
    expect(bar).toHaveClass(richTextClassNames.toolbarBar);
    expect(bar).not.toHaveClass(richTextClassNames.toolbarDock);
    expect(bar.style.bottom).toBe('');
    expect(bar.compareDocumentPosition(field()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(root).not.toHaveClass(richTextClassNames.rootDocked);
    expect(root.style.paddingBottom).toBe('');
  });

  // Клавиатуру открыло другое поле (название в «Новой задаче») — панель описания
  // над ней не встаёт; уходит фокус — панель возвращается в поток над полем, а не
  // остаётся над подвалом.
  it('docks the short toolbar above the keyboard only while the field has focus', async () => {
    vi.stubGlobal('visualViewport', {
      height: 400,
      offsetTop: 0,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
    vi.stubGlobal('innerHeight', 700);
    try {
      const onChange = vi.fn();
      const user = userEvent.setup();
      render(
        <>
          <input aria-label="Название" />
          <RichTextEditor
            content={DOC}
            label="Текст страницы"
            labels={LABELS}
            presentation="sheet"
            onChange={onChange}
          />
        </>,
      );
      const bar = (): HTMLElement => screen.getByRole('toolbar').parentElement as HTMLElement;
      await user.click(screen.getByRole('textbox', { name: 'Название' }));
      expect(bar()).toHaveClass(richTextClassNames.toolbarBar);

      await user.click(field());
      expect(bar()).toHaveClass(richTextClassNames.toolbarDock);
      // Кнопка панели фокус у поля не забирает: панель остаётся над клавиатурой.
      await user.click(screen.getByRole('button', { name: 'Жирный' }));
      expect(bar()).toHaveClass(richTextClassNames.toolbarDock);

      await user.click(screen.getByRole('textbox', { name: 'Название' }));
      expect(bar()).toHaveClass(richTextClassNames.toolbarBar);
      expect(bar().style.bottom).toBe('');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // Строка прямо над клавиатурой для ProseMirror ещё в кадре, но под панелью:
  // докрутка начинается за 48 до низа видимой части и оставляет запас.
  it('keeps the caret above the short toolbar at 375', async () => {
    vi.stubGlobal('visualViewport', {
      width: 375,
      height: 400,
      offsetTop: 0,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
    vi.stubGlobal('innerHeight', 700);
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined);
    // Каретка на 370–390: над клавиатурой (400), но под панелью (352).
    const rect = Range.prototype.getBoundingClientRect;
    Range.prototype.getBoundingClientRect = () => new DOMRect(16, 370, 0, 20);
    // Прокручивает только окно: у блоков jsdom нет размеров, и без этого
    // ProseMirror «прокручивал» бы каждого предка.
    const scrollTop = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
    const scrollLeft = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollLeft');
    const still = { configurable: true, get: () => 0, set: () => undefined };
    Object.defineProperty(Element.prototype, 'scrollTop', still);
    Object.defineProperty(Element.prototype, 'scrollLeft', still);
    try {
      const { user } = setup({ presentation: 'sheet' });
      await user.click(field());
      scrollBy.mockClear();
      await user.keyboard('x');
      expect(scrollBy).toHaveBeenLastCalledWith(0, 390 - 400 + 48 + 5);
    } finally {
      Range.prototype.getBoundingClientRect = rect;
      if (scrollTop && scrollLeft) {
        Object.defineProperty(Element.prototype, 'scrollTop', scrollTop);
        Object.defineProperty(Element.prototype, 'scrollLeft', scrollLeft);
      }
      scrollBy.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  // AMBT-319 (ревью wiki#51): субпиксельный зазор `visualViewport` и полоса
  // прокрутки дают остаток снизу без всякой клавиатуры. Принятый за клавиатуру,
  // он ставил панель у низа окна — снова поверх подвала шторки.
  it.each([1, 15, 83])('does not take a %ipx gap for a keyboard at 375', async (gap) => {
    vi.stubGlobal('visualViewport', {
      height: 700 - gap,
      offsetTop: 0,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
    vi.stubGlobal('innerHeight', 700);
    try {
      const { user } = setup({ presentation: 'sheet' });
      await user.click(field());
      const bar = screen.getByRole('toolbar').parentElement as HTMLElement;
      const root = field().closest('.ambt-rich-text') as HTMLElement;
      expect(bar).toHaveClass(richTextClassNames.toolbarBar);
      expect(bar.style.bottom).toBe('');
      expect(root).not.toHaveClass(richTextClassNames.rootDocked);
      expect(root.style.paddingBottom).toBe('');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // Клавиатуру открыло название, фокус переходит в описание: высота клавиатуры та
  // же, а панель встаёт над кареткой — каретку докручивает сам переход, не
  // следующий ввод.
  it('scrolls the caret above the docked toolbar when focus moves in with the keyboard open', async () => {
    vi.stubGlobal('visualViewport', {
      width: 375,
      height: 400,
      offsetTop: 0,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
    vi.stubGlobal('innerHeight', 700);
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined);
    // Каретка на 370–390: над клавиатурой (400), но под панелью (352).
    const rect = Range.prototype.getBoundingClientRect;
    Range.prototype.getBoundingClientRect = () => new DOMRect(16, 370, 0, 20);
    const scrollTop = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
    const scrollLeft = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollLeft');
    const still = { configurable: true, get: () => 0, set: () => undefined };
    Object.defineProperty(Element.prototype, 'scrollTop', still);
    Object.defineProperty(Element.prototype, 'scrollLeft', still);
    try {
      const user = userEvent.setup();
      render(
        <>
          <input aria-label="Название" />
          <RichTextEditor
            content={DOC}
            label="Текст страницы"
            labels={LABELS}
            presentation="sheet"
            onChange={vi.fn()}
          />
        </>,
      );
      await user.click(screen.getByRole('textbox', { name: 'Название' }));
      scrollBy.mockClear();
      await user.click(field());
      expect(screen.getByRole('toolbar').parentElement).toHaveClass(richTextClassNames.toolbarDock);
      expect(scrollBy).toHaveBeenLastCalledWith(0, 390 - 400 + 48 + 5);
    } finally {
      Range.prototype.getBoundingClientRect = rect;
      if (scrollTop && scrollLeft) {
        Object.defineProperty(Element.prototype, 'scrollTop', scrollTop);
        Object.defineProperty(Element.prototype, 'scrollLeft', scrollLeft);
      }
      scrollBy.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('shows the shortcuts hint until it is hidden', async () => {
    const onHide = vi.fn();
    const { user } = setup({ shortcutsHint: true, onHideShortcutsHint: onHide });
    expect(screen.getByText(/Быстрее с клавиатуры:/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Скрыть' }));
    expect(onHide).toHaveBeenCalledTimes(1);
  });
});

describe('RichTextEditor (react) — «/» K-24', () => {
  // Esc обрабатывает сам `@tiptap/suggestion` (`dispatchExit`): меню
  // закрывается, «/» остаётся текстом.
  it('closes the menu on Esc and keeps the «/» as text', async () => {
    const { user, onChange } = setup({ content: EMPTY });
    await user.click(field());
    await user.keyboard('/');
    expect(screen.getByRole('listbox', { name: 'Блоки' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox', { name: 'Блоки' })).toBeNull();
    expect(field()).not.toHaveAttribute('aria-controls');
    expect(last(onChange)).toContain('"text":"/"');
  });

  it('lists the blocks after «/», searches and inserts the chosen one', async () => {
    const { user, onChange } = setup({ content: EMPTY });
    await user.click(field());
    await user.keyboard('/');
    const list = screen.getByRole('listbox', { name: 'Блоки' });
    expect(within(list).getAllByRole('option')).toHaveLength(10);
    expect(field().getAttribute('aria-controls')).toBe(list.id);

    await user.keyboard('заг{ArrowDown}');
    expect(within(list).getAllByRole('option')).toHaveLength(3);
    expect(field()).toHaveAttribute(
      'aria-activedescendant',
      within(list).getByRole('option', { name: /Заголовок 2/ }).id,
    );
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('listbox', { name: 'Блоки' })).toBeNull();
    expect(last(onChange)).toContain('{"type":"heading","attrs":{"level":2}}');
    expect(last(onChange)).not.toContain('/заг');
  });

  // WK-13.4 (AMBT-107): на 375 у листа «/» нет видимой подписи «Блоки» и
  // сокращений Markdown — имя остаётся у списка.
  it('drops the title and the shortcuts from the sheet at 375', async () => {
    const { user } = setup({ content: EMPTY, presentation: 'sheet' });
    await user.click(field());
    await user.keyboard('/');
    const list = screen.getByRole('listbox', { name: 'Блоки' });
    const menu = list.parentElement as HTMLElement;

    expect(menu).toHaveClass(richTextClassNames.slashSheet);
    // Шесть блоков простого текста кадра: заголовки и три списка.
    expect(
      within(list)
        .getAllByRole('option')
        .map((option) => option.id.slice(list.id.length + 1)),
    ).toEqual(['heading1', 'heading2', 'heading3', 'bulletList', 'orderedList', 'taskList']);
    expect(menu.querySelector(`.${richTextClassNames.slashTitle}`)).toBeNull();
    expect(menu.querySelector(`.${richTextClassNames.slashShortcut}`)).toBeNull();
  });

  it('keeps the title and the shortcuts in the panel', async () => {
    const { user } = setup({ content: EMPTY });
    await user.click(field());
    await user.keyboard('/');
    const menu = screen.getByRole('listbox', { name: 'Блоки' }).parentElement as HTMLElement;

    expect(menu.querySelector(`.${richTextClassNames.slashTitle}`)).toHaveTextContent('Блоки');
    expect(menu.querySelectorAll(`.${richTextClassNames.slashShortcut}`).length).toBeGreaterThan(0);
  });

  it('says when no block matches', async () => {
    const { user } = setup({ content: EMPTY });
    await user.click(field());
    await user.keyboard('/видео');
    expect(screen.getByRole('status')).toHaveTextContent('Нет такого блока');
  });
});

describe('RichTextEditor (react) — link window (WK-12.17…12.19)', () => {
  it('links the selection after a valid address', async () => {
    const { user, onChange } = setup();
    await user.click(field());
    await user.keyboard('{Control>}a{/Control}');
    await user.click(screen.getByRole('button', { name: 'Ссылка' }));
    const dialog = await screen.findByRole('dialog', { name: 'Ссылка' });
    const apply = within(dialog).getByRole('button', { name: 'Применить' });
    expect(apply).toBeDisabled();

    const address = within(dialog).getByLabelText('Адрес');
    await user.type(address, 'docs.taiga.team');
    expect(
      within(dialog).getByText('Адрес должен начинаться с http:// или https://'),
    ).toBeVisible();
    expect(apply).toBeDisabled();

    await user.clear(address);
    await user.type(address, 'https://docs.taiga.team{Enter}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(last(onChange)).toContain('{"type":"link","attrs":{"href":"https://docs.taiga.team"}}');
  });

  // Пробел Unicode и символ формата в адресе — ссылку не ставим (AMBT-460).
  it.each([
    ['RLO', 'https://example.com/\u202Egpj.exe'],
    ['NBSP', 'https://example.com/a\u00A0b'],
  ])('refuses an address with %s and says why', async (_, href) => {
    const { user, onChange } = setup();
    await user.click(field());
    await user.keyboard('{Control>}a{/Control}');
    await user.click(screen.getByRole('button', { name: 'Ссылка' }));
    const dialog = await screen.findByRole('dialog', { name: 'Ссылка' });
    const apply = within(dialog).getByRole('button', { name: 'Применить' });
    await user.type(within(dialog).getByLabelText('Адрес'), `${href}{Enter}`);
    expect(within(dialog).getByText('В адресе пробел или невидимый символ')).toBeVisible();
    expect(apply).toBeDisabled();
    expect(JSON.stringify(onChange.mock.calls)).not.toContain('"type":"link"');
  });

  it('removes a link and keeps the text', async () => {
    const linked: RichTextDocument = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              marks: [{ type: 'link', attrs: { href: 'https://x.dev' } }],
              text: 'X',
            },
          ],
        },
      ],
    };
    const { user, onChange } = setup({ content: linked });
    await user.click(field());
    await user.keyboard('{Control>}a{/Control}{Control>}k{/Control}');
    const dialog = await screen.findByRole('dialog', { name: 'Ссылка' });
    expect(within(dialog).getByLabelText('Адрес')).toHaveValue('https://x.dev');
    await user.click(within(dialog).getByRole('button', { name: 'Убрать ссылку' }));
    expect(last(onChange)).toBe(
      JSON.stringify({
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'X' }] }],
      }),
    );
  });

  it('keeps «Link» off without a selection', async () => {
    const { user } = setup();
    await user.click(field());
    expect(screen.getByRole('button', { name: 'Ссылка' })).toHaveAttribute('aria-disabled', 'true');
  });
});
