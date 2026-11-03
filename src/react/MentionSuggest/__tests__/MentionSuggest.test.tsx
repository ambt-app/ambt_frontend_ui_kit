import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  avatarClassNames,
  type MentionOption,
  mentionSuggestClassNames,
  POPOVER_GAP,
  POPOVER_VIEWPORT_MARGIN,
} from '../../../core';
import { MentionSuggest } from '../MentionSuggest';
import type { MentionFieldRect, MentionSuggestHandle, MentionSuggestProps } from '../model/types';

const PEOPLE: MentionOption[] = [
  { value: 'u1', label: 'Д. Соколова', hint: 'd.sokolova@taiga.team', initials: 'ДС' },
  { value: 'u2', label: 'А. Соколов', hint: 'a.sokolov@taiga.team', initials: 'АС' },
  { value: 'u3', label: 'К. Кузнецова', initials: 'КК' },
];

/**
 * Поле комментария, как у трекера: подсказка открыта, пока перед кареткой «@»;
 * выбор вставляет имя. Разбор «@» здесь нарочно простой — он дело потребителя.
 */
const Composer = (
  props: Partial<MentionSuggestProps> & { onFieldKeyDown?: (key: string) => void },
) => {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const { onFieldKeyDown, ...rest } = props;
  return (
    <>
      <textarea
        ref={fieldRef}
        aria-label="Комментарий"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(event.target.value.endsWith('@'));
        }}
        onKeyDown={(event) => onFieldKeyDown?.(event.key)}
      />
      <MentionSuggest
        open={open}
        anchor={fieldRef.current}
        caretIndex={value.lastIndexOf('@')}
        options={PEOPLE}
        label="Упомянуть участника"
        onSelect={(option) => {
          setValue(`${value}${option.label} `);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
        {...rest}
      />
    </>
  );
};

const field = (): HTMLTextAreaElement =>
  screen.getByRole('textbox', { name: 'Комментарий' }) as HTMLTextAreaElement;

const typeMention = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.click(field());
  await user.keyboard('Привет, @');
};

describe('MentionSuggest (react)', () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('lists the people with a 26 plate, a name and an e-mail line', async () => {
    const user = userEvent.setup();
    render(<Composer />);

    await typeMention(user);

    const list = screen.getByRole('listbox', { name: 'Упомянуть участника' });
    expect(list.closest(`.${mentionSuggestClassNames.root}`)?.parentElement).toBe(document.body);
    const rows = screen.getAllByRole('option');
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent('Д. Соколова');
    expect(rows[0]).toHaveTextContent('d.sokolova@taiga.team');
    expect(rows[0]?.querySelector(`.${avatarClassNames.size26}`)).toHaveTextContent('ДС');
    // Без почты второй строки нет.
    expect(rows[2]?.querySelector(`.${mentionSuggestClassNames.hint}`)).toBeNull();
  });

  // APG: фокус в поле, активную строку называет `aria-activedescendant`.
  it('keeps the focus in the field and points it at the active row', async () => {
    const user = userEvent.setup();
    render(<Composer />);

    await typeMention(user);

    const rows = screen.getAllByRole('option');
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute('aria-autocomplete', 'list');
    expect(field()).toHaveAttribute('aria-activedescendant', rows[0]?.id);
    expect(rows[0]).toHaveAttribute('aria-selected', 'true');
    // `aria-controls` — на сам список, как у combobox по APG.
    expect(field().getAttribute('aria-controls')).toBe(
      screen.getByRole('listbox', { name: 'Упомянуть участника' }).id,
    );

    await user.keyboard('{ArrowDown}');
    expect(field()).toHaveAttribute('aria-activedescendant', rows[1]?.id);
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(field()).toHaveAttribute('aria-activedescendant', rows[2]?.id);
  });

  // Enter выбирает и не доходит до поля: ни новой строки, ни отправки.
  it('picks the active person on Enter, which never reaches the field', async () => {
    const user = userEvent.setup();
    const onFieldKeyDown = vi.fn();
    render(<Composer onFieldKeyDown={onFieldKeyDown} />);
    await typeMention(user);
    onFieldKeyDown.mockClear();

    await user.keyboard('{ArrowDown}{Enter}');

    expect(field()).toHaveValue('Привет, @А. Соколов ');
    expect(onFieldKeyDown).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).toBeNull();
    // Подсказка закрыта — атрибуты поля возвращены.
    expect(field()).not.toHaveAttribute('aria-activedescendant');
    expect(field()).not.toHaveAttribute('aria-controls');
  });

  it('picks on Tab too', async () => {
    const user = userEvent.setup();
    render(<Composer />);
    await typeMention(user);

    await user.keyboard('{Tab}');

    expect(field()).toHaveValue('Привет, @Д. Соколова ');
    expect(field()).toHaveFocus();
  });

  // Esc закрывает подсказку и дальше не идёт — шторка вокруг поля его не видит.
  it('closes on Esc and keeps it from the drawer around', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onDocumentKey = vi.fn();
    document.addEventListener('keydown', onDocumentKey);
    render(<Composer onClose={onClose} />);
    await typeMention(user);

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledWith('escape');
    expect(onDocumentKey).not.toHaveBeenCalledWith(expect.objectContaining({ key: 'Escape' }));
    document.removeEventListener('keydown', onDocumentKey);
  });

  // Нажатие на строку выбирает её; фокус остаётся в поле.
  it('picks a row on a press without taking the focus', async () => {
    const user = userEvent.setup();
    render(<Composer />);
    await typeMention(user);

    await user.click(screen.getByRole('option', { name: /К\. Кузнецова/ }));

    expect(field()).toHaveValue('Привет, @К. Кузнецова ');
    expect(field()).toHaveFocus();
  });

  it('asks to close once the field loses the focus', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Composer onClose={onClose} />);
    await typeMention(user);

    act(() => {
      field().blur();
    });

    expect(onClose).toHaveBeenCalledWith('blur');
  });

  // NF-07.16 и NF-07.17 — подписи потребителя; без выдачи Enter — новая строка.
  it('shows the empty and the error line and lets Enter through to the field', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Composer options={[]} emptyText="Никого не нашли" errorText="Не загрузился" />,
    );
    await typeMention(user);

    expect(await screen.findByRole('status')).toHaveTextContent('Никого не нашли');
    // Список остаётся — пустым: на него ссылается поле.
    expect(screen.getByRole('listbox')).toBeEmptyDOMElement();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(field()).not.toHaveAttribute('aria-activedescendant');

    rerender(<Composer status="error" emptyText="Никого не нашли" errorText="Не загрузился" />);
    expect(screen.getByRole('status')).toHaveTextContent('Не загрузился');
  });

  it('shows the loading line while the directory loads', async () => {
    const user = userEvent.setup();
    render(<Composer status="loading" loadingText="Загрузка…" />);
    await typeMention(user);

    expect(screen.getByRole('status')).toHaveTextContent('Загрузка…');
  });

  // Живой регион монтируется пустым, текст приходит следующим коммитом: иначе
  // скринридер, увидев узел вместе с текстом, мог бы его не прочесть. Пока
  // выдача есть, регион пуст и без полей.
  it('keeps the status region mounted and empty while there are matches', async () => {
    const user = userEvent.setup();
    render(<Composer />);
    await typeMention(user);

    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    expect(status).not.toHaveClass(mentionSuggestClassNames.status);
  });

  // NF-07.16 у правого края: текст строки состояния приходит коммитом позже,
  // и прижим считается по её ширине, а не по пустой плашке.
  it('keeps the status line inside the window at the right edge', async () => {
    const user = userEvent.setup();
    const rect = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this instanceof HTMLTextAreaElement) {
        return { left: 900, top: 500, bottom: 544, right: 1000, width: 100, height: 44 } as DOMRect;
      }
      if (this.classList.contains(mentionSuggestClassNames.root)) {
        const width = this.textContent ? 300 : 14;
        const left = Number.parseFloat(this.style.left) || 0;
        return { left, top: 0, bottom: 0, right: left + width, width, height: 0 } as DOMRect;
      }
      return rect.call(this);
    });
    render(<Composer presentation="panel" options={[]} emptyText="Никого не нашли" />);
    await typeMention(user);

    expect(await screen.findByRole('status')).toHaveTextContent('Никого не нашли');
    const panel = document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    expect(Number.parseFloat(panel?.style.left ?? '') + 300).toBeLessThanOrEqual(window.innerWidth);
  });

  // Набор следующей буквы не перескакивает выбор на другого человека.
  it('keeps the active person while the matches narrow', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Composer />);
    await typeMention(user);
    await user.keyboard('{ArrowDown}');

    rerender(<Composer options={PEOPLE.slice(1)} />);

    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('option')[0]).toHaveTextContent('А. Соколов');
  });

  // Набор после «@» переносит строку — место перемеряется на вводе, хотя номер
  // «@» и рамка поля те же.
  it('re-measures its place as the field takes input', async () => {
    const user = userEvent.setup();
    render(<Composer onClose={() => undefined} />);
    await typeMention(user);
    const measure = vi.spyOn(field(), 'getBoundingClientRect');

    fireEvent.input(field());

    expect(measure).toHaveBeenCalled();
  });

  // NF-07.5: на 375 — над полем во всю ширину, строки под палец.
  it('spans the field and marks the narrow view', async () => {
    const user = userEvent.setup();
    render(<Composer presentation="sheet" />);
    field().getBoundingClientRect = () =>
      ({ left: 16, top: 500, bottom: 544, right: 359, width: 343, height: 44 }) as DOMRect;

    await typeMention(user);
    fireEvent(window, new Event('resize'));

    const panel = document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    expect(panel).toHaveClass(mentionSuggestClassNames.rootSheet);
    expect(panel?.style.left).toBe('16px');
    expect(panel?.style.width).toBe('343px');
  });
});

/** «@» в редакторе: строка каретки посреди длинного документа. */
const CARET: MentionFieldRect = { left: 512, top: 480, bottom: 502, width: 64 };

/**
 * Редактор оформленного текста, как у вики (ADR-067, решение 7): фокус в
 * `contenteditable`, место «@» отдаёт сам редактор, нажатия он передаёт
 * подсказке через ручку — как `onKeyDown` подсказки TipTap.
 */
const Editor = ({
  forward = true,
  rect = CARET,
  onEditorKey,
  ...props
}: Partial<MentionSuggestProps> & {
  forward?: boolean;
  rect?: MentionFieldRect | null;
  onEditorKey?: (key: string) => void;
}) => {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const handle = useRef<MentionSuggestHandle>(null);
  const [picked, setPicked] = useState('');
  const [open, setOpen] = useState(true);
  return (
    <>
      {/* biome-ignore lint/a11y/useSemanticElements: contenteditable редактора — оформленный текст, а textarea держит только строку */}
      <div
        ref={setElement}
        role="textbox"
        aria-label="Текст страницы"
        aria-multiline="true"
        contentEditable
        suppressContentEditableWarning
        tabIndex={0}
        onKeyDown={(event) => {
          if (forward && handle.current?.onKeyDown(event.nativeEvent)) {
            return;
          }
          onEditorKey?.(event.key);
        }}
      >
        {picked}
      </div>
      <MentionSuggest
        ref={handle}
        open={open}
        anchor={element ? { element, getRect: () => rect } : null}
        options={PEOPLE}
        label="Упомянуть участника"
        onSelect={(option) => {
          setPicked(option.label);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
        {...props}
      />
    </>
  );
};

const editor = (): HTMLElement => screen.getByRole('textbox', { name: 'Текст страницы' });

describe('MentionSuggest (react) — virtual anchor', () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('wires the editor to the list and takes the keys handed over by the editor', async () => {
    const user = userEvent.setup();
    const onEditorKey = vi.fn();
    render(<Editor onEditorKey={onEditorKey} />);
    await user.click(editor());

    const rows = screen.getAllByRole('option');
    expect(editor()).toHaveAttribute('aria-autocomplete', 'list');
    expect(editor().getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
    expect(editor()).toHaveAttribute('aria-activedescendant', rows[0]?.id);

    await user.keyboard('{ArrowDown}');
    expect(editor()).toHaveAttribute('aria-activedescendant', rows[1]?.id);

    await user.keyboard('{Enter}');
    expect(editor()).toHaveTextContent('А. Соколов');
    expect(screen.queryByRole('listbox')).toBeNull();
    // Забранные нажатия до редактора не дошли.
    expect(onEditorKey).not.toHaveBeenCalled();
  });

  // Своего слушателя у виртуального якоря нет: иначе Enter и стрелки
  // сработали бы дважды — у подсказки и в редакторе.
  it('does not listen to the keys of the editor on its own', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Editor forward={false} onSelect={onSelect} />);
    await user.click(editor());
    const rows = screen.getAllByRole('option');

    await user.keyboard('{ArrowDown}{Enter}');

    expect(editor()).toHaveAttribute('aria-activedescendant', rows[0]?.id);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('closes on Esc and keeps it from the drawer around', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onDocumentKey = vi.fn();
    document.addEventListener('keydown', onDocumentKey);
    render(<Editor onClose={onClose} />);
    await user.click(editor());

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledWith('escape');
    expect(onDocumentKey).not.toHaveBeenCalledWith(expect.objectContaining({ key: 'Escape' }));
    document.removeEventListener('keydown', onDocumentKey);
  });

  it('lets every key through once it is closed', () => {
    const handle = { current: null as MentionSuggestHandle | null };
    const element = document.createElement('div');
    document.body.append(element);
    render(
      <MentionSuggest
        ref={handle}
        open={false}
        anchor={{ element, getRect: () => CARET }}
        options={PEOPLE}
        onSelect={() => undefined}
        onClose={() => undefined}
      />,
    );

    const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    expect(handle.current?.onKeyDown(event)).toBe(false);
    expect(event.defaultPrevented).toBe(false);
  });

  it('asks to close once the editor loses the focus', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Editor onClose={onClose} />);
    await user.click(editor());

    act(() => {
      editor().blur();
    });

    expect(onClose).toHaveBeenCalledWith('blur');
  });

  // От 768 — под «@», под строкой каретки (WK-14.1, AMBT-148): над ней
  // заголовок и панель инструментов. Считается от строки, а не от документа.
  it('stands at the «@» under the caret line', async () => {
    const user = userEvent.setup();
    render(<Editor presentation="panel" />);
    editor().getBoundingClientRect = () =>
      ({ left: 320, top: -600, bottom: 2400, right: 1040, width: 720, height: 3000 }) as DOMRect;
    await user.click(editor());
    fireEvent(window, new Event('resize'));

    const panel = document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    expect(panel?.style.left).toBe('512px');
    expect(panel?.style.top).toBe(`${CARET.bottom + POPOVER_GAP}px`);
    expect(panel?.style.bottom).toBe('');
  });

  // 375: во всю ширину редактора, над строкой каретки.
  it('spans the editor on a narrow screen', async () => {
    const user = userEvent.setup();
    render(<Editor presentation="sheet" />);
    editor().getBoundingClientRect = () =>
      ({ left: 16, top: -200, bottom: 1600, right: 359, width: 343, height: 1800 }) as DOMRect;
    await user.click(editor());
    fireEvent(window, new Event('resize'));

    const panel = document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    expect(panel).toHaveClass(mentionSuggestClassNames.rootSheet);
    expect(panel?.style.left).toBe('16px');
    expect(panel?.style.width).toBe('343px');
  });

  // 375 в редакторе (WK-14.6, AMBT-134): лист во всю ширину окна над
  // сокращённой панелью и клавиатурой, строки 52.
  it('docks the sheet above the toolbar with sheetBottom', async () => {
    const user = userEvent.setup();
    render(<Editor presentation="sheet" sheetBottom={348} />);
    await user.click(editor());
    fireEvent(window, new Event('resize'));

    const panel = document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    expect(panel).toHaveClass(
      mentionSuggestClassNames.rootSheet,
      mentionSuggestClassNames.rootDocked,
    );
    expect(panel?.style.left).toBe('0px');
    expect(panel?.style.width).toBe(`${window.innerWidth}px`);
    expect(panel?.style.bottom).toBe('348px');
  });

  // Прижатый лист мерится как меню «/» — до половины окна, без предела в пять
  // строк: на высоком телефоне иначе так и не дорастал бы (ревью #113).
  it('drops the five-row limit for the docked sheet', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 8 }, (_, index) => ({
      value: `u${index}`,
      label: `Участник ${index}`,
      initials: 'УЧ',
    }));
    // Строка 52: пятая кончается на 260 — так мерил бы предел в пять строк.
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      const rows = Array.from(this.parentElement?.children ?? []);
      const index = this.getAttribute('role') === 'option' ? rows.indexOf(this) : -1;
      return {
        top: 0,
        bottom: index < 0 ? 0 : (index + 1) * 52,
        left: 0,
        right: 0,
        width: 0,
        height: 0,
      } as DOMRect;
    });
    render(<Editor presentation="sheet" sheetBottom={348} options={many} />);
    await user.click(editor());
    fireEvent(window, new Event('resize'));

    const panel = document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    expect(panel?.style.maxHeight).toBe(
      `${Math.min(window.innerHeight / 2, window.innerHeight - 348 - POPOVER_VIEWPORT_MARGIN)}px`,
    );
    rect.mockRestore();
  });

  // Редактор не знает, где «@» (узел подсказки ещё не отрисован), — панель не
  // видна и по невидимому списку не выбирает: Enter и стрелки — редактору, Esc
  // по-прежнему закрывает.
  it('stays hidden and leaves the keys to the editor while it cannot place the «@»', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onClose = vi.fn();
    const onEditorKey = vi.fn();
    render(<Editor rect={null} onSelect={onSelect} onClose={onClose} onEditorKey={onEditorKey} />);
    await user.click(editor());

    const panel = document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    expect(panel?.style.visibility).toBe('hidden');
    // Невидимый список поле не называет: ни связи, ни активной строки.
    expect(editor()).not.toHaveAttribute('aria-controls');
    expect(editor()).not.toHaveAttribute('aria-autocomplete');
    expect(editor()).not.toHaveAttribute('aria-activedescendant');

    await user.keyboard('{ArrowDown}{Enter}{Tab}');
    expect(onSelect).not.toHaveBeenCalled();
    expect(onEditorKey.mock.calls.map(([key]) => key)).toEqual(['ArrowDown', 'Enter', 'Tab']);

    await user.click(editor());
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledWith('escape');
  });

  // Место «@» нашлось (узел подсказки отрисован) — поле связывается со списком.
  it('links the editor to the list once it can place the «@»', () => {
    const { rerender } = render(<Editor rect={null} />);
    expect(editor()).not.toHaveAttribute('aria-controls');

    rerender(<Editor rect={CARET} />);
    expect(editor().getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
    expect(editor()).toHaveAttribute('aria-autocomplete', 'list');
    expect(editor()).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[0]?.id);

    rerender(<Editor rect={null} />);
    expect(editor()).not.toHaveAttribute('aria-controls');
    expect(editor()).not.toHaveAttribute('aria-autocomplete');
    expect(editor()).not.toHaveAttribute('aria-activedescendant');
  });
});

/** Подсказка страниц вики «[[» (K-44, NF-17.5…17.11). */
describe('MentionSuggest (react) — pages', () => {
  afterEach(cleanup);

  const PAGES: MentionOption[] = [
    { value: '42', label: 'Комментарии к задачам', hint: 'Разработка', meta: '42' },
    { value: '58', label: 'Комментарии к релизам', hint: 'Общее', meta: '58' },
  ];

  const open = async (props: Partial<MentionSuggestProps>) => {
    const user = userEvent.setup();
    render(<Composer kind="pages" options={PAGES} label="Сослаться на страницу" {...props} />);
    await user.type(screen.getByRole('textbox', { name: 'Комментарий' }), '@');
  };

  it('draws a page row: icon, title with the match, space and number', async () => {
    await open({ query: 'нт' });

    const listbox = screen.getByRole('listbox', { name: 'Сослаться на страницу' });
    expect(listbox.closest(`.${mentionSuggestClassNames.root}`)).toHaveClass(
      mentionSuggestClassNames.rootPages,
    );
    const [first] = screen.getAllByRole('option');
    expect(first?.querySelector(`.${mentionSuggestClassNames.icon} svg`)).not.toBeNull();
    expect(first?.querySelector(`.${avatarClassNames.root}`)).toBeNull();
    expect(first?.querySelector('mark')).toHaveTextContent(/^нт$/);
    expect(first?.querySelector(`.${mentionSuggestClassNames.hint}`)).toHaveTextContent(
      'Разработка',
    );
    expect(first?.querySelector(`.${mentionSuggestClassNames.meta}`)).toHaveTextContent('42');
  });

  it('adds the note under the list', async () => {
    await open({ note: 'Показаны первые 20 — уточните запрос' });

    expect(screen.getByText('Показаны первые 20 — уточните запрос')).toHaveClass(
      mentionSuggestClassNames.note,
    );
  });

  // Ревью #126: на прижатом листе со сноской прокручивается список, без потолка.
  it('scrolls only the list over the note on a docked sheet', async () => {
    await open({
      presentation: 'sheet',
      sheetBottom: 48,
      note: 'Показаны первые 20 — уточните запрос',
    });

    const listbox = screen.getByRole('listbox', { name: 'Сослаться на страницу' });
    expect(listbox).toHaveClass(mentionSuggestClassNames.listScroll);
    expect(listbox.style.maxHeight).toBe('');
    expect(screen.getByText('Показаны первые 20 — уточните запрос').previousElementSibling).toBe(
      listbox,
    );
  });

  it('shows a skeleton while loading and keeps the label for screen readers', async () => {
    await open({ options: [], status: 'loading', loadingText: 'Загрузка…' });

    const root = document.querySelector(`.${mentionSuggestClassNames.root}`);
    expect(root?.querySelectorAll(`.${mentionSuggestClassNames.skeleton}`)).toHaveLength(3);
    const status = await screen.findByText('Загрузка…');
    expect(status).toHaveClass(mentionSuggestClassNames.statusHidden);
  });
});
