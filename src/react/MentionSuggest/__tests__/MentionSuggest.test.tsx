import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  avatarClassNames,
  MENTION_MAX_WIDTH,
  MENTION_PAGES_MAX_WIDTH,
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

  // AMBT-481: фото в плашке 26, инициалы — откат при ошибке загрузки.
  it('shows a person photo in the plate and falls back to the initials', async () => {
    const user = userEvent.setup();
    render(
      <Composer
        options={[
          { ...(PEOPLE[0] as MentionOption), avatarSrc: '/a/ds.webp' },
          PEOPLE[1] as MentionOption,
        ]}
      />,
    );

    await typeMention(user);

    const [withPhoto, without] = screen.getAllByRole('option');
    const plate = withPhoto?.querySelector(`.${avatarClassNames.size26}`) as HTMLElement;
    const image = plate.querySelector('img') as HTMLImageElement;
    expect(image).toHaveAttribute('src', '/a/ds.webp');
    fireEvent.error(image);
    expect(plate.querySelector('img')).toBeNull();
    expect(plate).toHaveTextContent('ДС');
    expect(without?.querySelector('img')).toBeNull();
  });

  // NF-33.4 (ADR-093, р. 7): метка «Гость» — Badge neutral сразу за именем, словом и на 375.
  it('puts a guest badge right after the name', async () => {
    const user = userEvent.setup();
    render(
      <Composer
        options={[
          { value: 'am', label: 'А. Морозов', hint: 'a.morozov@severstroy.ru', badge: 'Гость' },
          PEOPLE[0] as MentionOption,
        ]}
      />,
    );

    await typeMention(user);

    const [guest, member] = screen.getAllByRole('option');
    expect(guest).toHaveAccessibleName(expect.stringContaining('Гость'));
    const line = guest?.querySelector(`.${mentionSuggestClassNames.line}`) as HTMLElement;
    expect(line.firstElementChild).toHaveClass(mentionSuggestClassNames.label);
    expect(line.firstElementChild).toHaveTextContent('А. Морозов');
    expect(line.lastElementChild).toHaveClass('ambt-badge', 'ambt-badge--neutral');
    expect(line.nextElementSibling).toHaveClass(mentionSuggestClassNames.hint);
    expect(member?.querySelector(`.${mentionSuggestClassNames.line}`)).toBeNull();
    expect(member?.querySelector('.ambt-badge')).toBeNull();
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

/**
 * Описание задачи в правке (NF-17.5…17.11, TW-14.57): поле растёт до 600, и
 * подсказка «[[» стоит под строкой курсора, а не над полем. Здесь «[[» — «@»:
 * разбор триггера — дело потребителя. Подсказка открыта, пока в тексте есть
 * «@», — набранное после него может уйти на следующую строку.
 */
const Description = (props: Partial<MentionSuggestProps>) => {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');
  return (
    <>
      <textarea
        ref={fieldRef}
        aria-label="Описание"
        // Рамки нет: у jsdom своя рамка поля по умолчанию.
        style={{ lineHeight: '20px', borderWidth: 0 }}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <MentionSuggest
        open={value.includes('@')}
        anchor={fieldRef.current}
        caretIndex={value.lastIndexOf('@')}
        options={PEOPLE}
        presentation="panel"
        onSelect={() => undefined}
        onClose={() => undefined}
        {...props}
      />
    </>
  );
};

describe('MentionSuggest (react) — under the caret line', () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  /**
   * Поле от шапки шторки до низа окна; строка зеркала — 20 на каждый перенос до
   * каретки, знак — 8 от начала её строки.
   */
  const layOut = (): HTMLTextAreaElement => {
    const description = screen.getByRole('textbox', { name: 'Описание' }) as HTMLTextAreaElement;
    description.getBoundingClientRect = () =>
      ({ left: 40, top: 100, bottom: 700, right: 740, width: 700, height: 600 }) as DOMRect;
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      const before = this.previousSibling?.textContent ?? '';
      return (before.split('\n').length - 1) * 20;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      const before = this.previousSibling?.textContent ?? '';
      return (before.split('\n').at(-1)?.length ?? 0) * 8;
    });
    return description;
  };

  const panel = (): HTMLElement | null =>
    document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);

  it('stands over the whole field by default — the comment field', async () => {
    const user = userEvent.setup();
    render(<Description />);
    await user.click(layOut());

    await user.keyboard('Контекст{Shift>}{Enter}{/Shift}Что сделать{Shift>}{Enter}{/Shift}@');

    expect(panel()?.style.bottom).toBe(`${window.innerHeight - 100 + POPOVER_GAP}px`);
    expect(panel()?.style.top).toBe('');
  });

  it('stands under the caret line with anchorMode="caret"', async () => {
    const user = userEvent.setup();
    render(<Description anchorMode="caret" />);
    await user.click(layOut());

    await user.keyboard('Контекст{Shift>}{Enter}{/Shift}Что сделать{Shift>}{Enter}{/Shift}@');

    // Третья строка: 100 + 40 … 160.
    expect(panel()?.style.top).toBe(`${160 + POPOVER_GAP}px`);
    expect(panel()?.style.bottom).toBe('');
  });

  // Набранное после «@» ушло на следующую строку: строка — по `selectionStart`,
  // перемер — на вводе.
  it('follows the caret to the next line as the field takes input', async () => {
    const user = userEvent.setup();
    render(<Description anchorMode="caret" />);
    await user.click(layOut());
    await user.keyboard('Схема — в @');
    expect(panel()?.style.top).toBe(`${120 + POPOVER_GAP}px`);

    await user.keyboard('{Shift>}{Enter}{/Shift}Ком');

    expect(panel()?.style.top).toBe(`${140 + POPOVER_GAP}px`);
  });

  // Каретка ушла на другую строку без ввода — стрелками или щелчком внутри
  // запроса: перемер — на `selectionchange`. jsdom его у поля не шлёт — здесь
  // за браузер: у поля событие всплывает, прежние движки шлют его документу.
  it('follows the caret moved to another line without input', async () => {
    const user = userEvent.setup();
    render(<Description anchorMode="caret" />);
    const description = layOut();
    await user.click(description);
    await user.keyboard('Схема — в @Ком{Shift>}{Enter}{/Shift}мент');
    expect(panel()?.style.top).toBe(`${140 + POPOVER_GAP}px`);

    await user.keyboard('{ArrowLeft>5/}');
    expect(description.selectionStart).toBe(description.value.indexOf('\n'));
    fireEvent(description, new Event('selectionchange', { bubbles: true }));
    expect(panel()?.style.top).toBe(`${120 + POPOVER_GAP}px`);

    await user.keyboard('{ArrowRight}');
    fireEvent(document, new Event('selectionchange'));
    expect(panel()?.style.top).toBe(`${140 + POPOVER_GAP}px`);
  });

  // Строка — по каретке, левый край — по «@» (`caretIndex`): набранное после
  // него панель вбок не двигает.
  it('keeps the left edge under the trigger as the query grows', async () => {
    const user = userEvent.setup();
    render(<Description anchorMode="caret" />);
    await user.click(layOut());

    await user.keyboard('Контекст{Shift>}{Enter}{/Shift}Схема — в @Ком');

    // «@» — после десяти знаков второй строки: 40 + 10 × 8.
    expect(panel()?.style.left).toBe('120px');
    expect(panel()?.style.top).toBe(`${140 + POPOVER_GAP}px`);
  });

  it('re-measures the caret line as the field scrolls', async () => {
    const user = userEvent.setup();
    render(<Description anchorMode="caret" />);
    const description = layOut();
    await user.click(description);
    await user.keyboard('Контекст{Shift>}{Enter}{/Shift}Что сделать{Shift>}{Enter}{/Shift}@');

    Object.defineProperty(description, 'scrollTop', { configurable: true, value: 30 });
    fireEvent.scroll(description);

    expect(panel()?.style.top).toBe(`${130 + POPOVER_GAP}px`);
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

  // 375 в чате (CH-8.1.6, AMBT-707): узел редактора — только поле между скрепкой и «Отправить»,
  // а панель в кадре идёт по ряду целиком и стоит над ним с зазором, а не над строкой каретки.
  it('stands over the row of the consumer on a narrow screen, not over the caret line', async () => {
    const user = userEvent.setup();
    const row = document.createElement('div');
    row.getBoundingClientRect = () =>
      ({ left: 16, top: 700, bottom: 748, right: 359, width: 343, height: 48 }) as DOMRect;
    document.body.append(row);
    render(<Editor presentation="sheet" sheetField={row} />);
    editor().getBoundingClientRect = () =>
      ({ left: 68, top: 708, bottom: 740, right: 307, width: 239, height: 32 }) as DOMRect;
    await user.click(editor());
    fireEvent(window, new Event('resize'));

    const panel = document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    expect(panel).toHaveClass(mentionSuggestClassNames.rootSheet);
    expect(panel?.style.left).toBe('16px');
    expect(panel?.style.width).toBe('343px');
    expect(panel?.style.bottom).toBe(`${window.innerHeight - 700 + POPOVER_GAP}px`);
    expect(panel?.style.top).toBe('');
    row.remove();
  });

  // Чат передаёт ряд на всех ширинах: от 768 панель остаётся у каретки (CH-8.1.1).
  it('keeps the panel at the caret from 768 even when the row is passed', async () => {
    const user = userEvent.setup();
    const row = document.createElement('div');
    row.getBoundingClientRect = () =>
      ({ left: 16, top: 700, bottom: 748, right: 359, width: 343, height: 48 }) as DOMRect;
    document.body.append(row);
    render(<Editor presentation="panel" sheetField={row} />);
    editor().getBoundingClientRect = () =>
      ({ left: 320, top: -600, bottom: 2400, right: 1040, width: 720, height: 3000 }) as DOMRect;
    await user.click(editor());
    fireEvent(window, new Event('resize'));

    const panel = document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    expect(panel?.style.left).toBe('512px');
    expect(panel?.style.top).toBe(`${CARET.bottom + POPOVER_GAP}px`);
    row.remove();
  });

  // Док важнее: лист у низа окна ряда не читает (WK-14.6).
  it('ignores the row of the consumer when the sheet is docked', async () => {
    const user = userEvent.setup();
    const row = document.createElement('div');
    row.getBoundingClientRect = () =>
      ({ left: 16, top: 700, bottom: 748, right: 359, width: 343, height: 48 }) as DOMRect;
    document.body.append(row);
    render(<Editor presentation="sheet" sheetBottom={348} sheetField={row} />);
    await user.click(editor());
    fireEvent(window, new Event('resize'));

    const panel = document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    expect(panel?.style.left).toBe('0px');
    expect(panel?.style.bottom).toBe('348px');
    row.remove();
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
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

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

  const NOTE = 'Показаны первые 20 — уточните запрос';
  const note = (): HTMLElement | null =>
    document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.note}`);

  // Сноска на экране — под списком; скринридер слышит её из живого региона:
  // фокус в поле, сама сноска не в фокусе и не в имени списка.
  it('adds the note under the list and reads it from the live region', async () => {
    await open({ note: NOTE });

    expect(note()).toHaveTextContent(NOTE);
    expect(note()).toHaveAttribute('aria-hidden', 'true');
    const status = screen.getByRole('status');
    await waitFor(() => expect(status).toHaveTextContent(NOTE));
    expect(status).toHaveClass(mentionSuggestClassNames.statusHidden);
  });

  // Сноска — о выдаче: без списка (пусто, сбой, загрузка) её нет ни на экране,
  // ни в живом регионе — там строка состояния.
  const withoutList: [string, Partial<MentionSuggestProps>, string][] = [
    ['empty', { options: [], emptyText: 'Ничего не нашлось' }, 'Ничего не нашлось'],
    ['error', { status: 'error', errorText: 'Список не загрузился' }, 'Список не загрузился'],
    ['loading', { options: [], status: 'loading', loadingText: 'Загрузка…' }, 'Загрузка…'],
  ];
  it.each(withoutList)('drops the note without the list (%s)', async (_, props, line) => {
    await open({ note: NOTE, ...props });

    expect(note()).toBeNull();
    expect(screen.getByRole('listbox', { name: 'Сослаться на страницу' })).not.toHaveClass(
      mentionSuggestClassNames.listScroll,
    );
    const status = screen.getByRole('status');
    await waitFor(() => expect(status).toHaveTextContent(line));
    expect(status).not.toHaveTextContent(NOTE);
  });

  // K-44: панель страниц — до 380, у людей по-прежнему 340.
  it('lets the pages panel grow to 380', async () => {
    await open({ presentation: 'panel' });
    expect(
      document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`)?.style.maxWidth,
    ).toBe(`${MENTION_PAGES_MAX_WIDTH}px`);
    cleanup();

    await open({ presentation: 'panel', kind: 'people' });
    expect(
      document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`)?.style.maxWidth,
    ).toBe(`${MENTION_MAX_WIDTH}px`);
  });

  // K-44: со сноской пять строк держит список, а не панель — сноска не уходит
  // за край прокрутки; без сноски предел, как прежде, у панели.
  it('limits the list, not the panel, to five rows over the note', async () => {
    const many = Array.from({ length: 8 }, (_, index) => ({
      value: `${index}`,
      label: `Страница ${index}`,
      hint: 'Разработка',
      meta: `${index}`,
    }));
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      if (this instanceof HTMLTextAreaElement) {
        return { left: 100, top: 500, bottom: 544, right: 500, width: 400, height: 44 } as DOMRect;
      }
      // Строка 32: пятая кончается на 160 от верха списка.
      const rows = Array.from(this.parentElement?.children ?? []);
      const index = this.getAttribute('role') === 'option' ? rows.indexOf(this) : -1;
      const bottom = index < 0 ? 0 : (index + 1) * 32;
      return { left: 0, top: 0, bottom, right: 0, width: 0, height: 0 } as DOMRect;
    });
    const panelOf = (): HTMLElement | null =>
      document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`);
    const listbox = (): HTMLElement =>
      screen.getByRole('listbox', { name: 'Сослаться на страницу' });

    await open({ presentation: 'panel', options: many, note: NOTE });
    expect(listbox().style.maxHeight).toBe('160px');
    expect(panelOf()?.style.maxHeight).toBe(`${500 - POPOVER_GAP - POPOVER_VIEWPORT_MARGIN}px`);
    cleanup();

    await open({ presentation: 'panel', options: many });
    expect(listbox().style.maxHeight).toBe('');
    // Предел панели — до низа пятой строки плюс её нижние поле и рамка.
    const panel = panelOf() as HTMLElement;
    const { paddingBottom, borderBottomWidth } = getComputedStyle(panel);
    const below =
      (Number.parseFloat(paddingBottom) || 0) + (Number.parseFloat(borderBottomWidth) || 0);
    expect(panel.style.maxHeight).toBe(`${160 + below}px`);
  });

  // Ревью #126: на прижатом листе со сноской прокручивается список, без потолка.
  it('scrolls only the list over the note on a docked sheet', async () => {
    await open({ presentation: 'sheet', sheetBottom: 48, note: NOTE });

    const listbox = screen.getByRole('listbox', { name: 'Сослаться на страницу' });
    expect(listbox).toHaveClass(mentionSuggestClassNames.listScroll);
    expect(listbox.style.maxHeight).toBe('');
    expect(note()?.previousElementSibling).toBe(listbox);
  });

  it('shows a skeleton while loading and keeps the label for screen readers', async () => {
    await open({ options: [], status: 'loading', loadingText: 'Загрузка…' });

    const root = document.querySelector(`.${mentionSuggestClassNames.root}`);
    expect(root?.querySelectorAll(`.${mentionSuggestClassNames.skeleton}`)).toHaveLength(3);
    const status = await screen.findByText('Загрузка…');
    expect(status).toHaveClass(mentionSuggestClassNames.statusHidden);
  });
});

/**
 * Группы подсказки «@» (AMBT-695, K7b; CH-8.1): люди, отделы, @канал. Заголовки, вид строки отдела и
 * @канал, строка клавиш и пустая выдача с пояснением.
 */
describe('MentionSuggest (react) — departments and @channel', () => {
  const MIXED: MentionOption[] = [
    PEOPLE[0] as MentionOption,
    PEOPLE[1] as MentionOption,
    { value: 'd-be', label: '@Бэкенд', kind: 'department', hint: 'увидят 5 из 6' },
    {
      value: 'd-an',
      label: '@Аналитика',
      kind: 'department',
      hint: 'Уведомляются те, кто уже открывал чат',
    },
    { value: 'all', label: '@канал', kind: 'channel', hint: 'уведомит 11 человек' },
  ];
  const GROUPS = { person: 'Люди', department: 'Отделы', channel: 'Все' };

  it('shows the group captions and names each group for a screen reader', async () => {
    const user = userEvent.setup();
    render(<Composer options={MIXED} groups={GROUPS} />);
    await typeMention(user);

    expect(screen.getByRole('group', { name: 'Люди' })).toContainElement(
      screen.getByRole('option', { name: /Д\. Соколова/ }),
    );
    expect(screen.getByRole('group', { name: 'Отделы' })).toContainElement(
      screen.getByRole('option', { name: /@Бэкенд/ }),
    );
    expect(screen.getByRole('group', { name: 'Все' })).toContainElement(
      screen.getByRole('option', { name: /@канал/ }),
    );
    // Заголовок — не пункт: выбирается пять строк, а не восемь.
    expect(screen.getAllByRole('option')).toHaveLength(5);
  });

  it('keeps the list flat without groups: no captions, no group wrappers', async () => {
    const user = userEvent.setup();
    render(<Composer options={MIXED} />);
    await typeMention(user);

    expect(screen.queryAllByRole('group')).toHaveLength(0);
    expect(document.querySelector(`.${mentionSuggestClassNames.group}`)).toBeNull();
    expect(screen.getAllByRole('option')).toHaveLength(5);
  });

  it('drops the caption of a kind without a label and keeps its rows', async () => {
    const user = userEvent.setup();
    render(<Composer options={MIXED} groups={{ department: 'Отделы' }} />);
    await typeMention(user);

    expect(screen.getAllByRole('group')).toHaveLength(1);
    expect(screen.getAllByRole('option')).toHaveLength(5);
  });

  // CH-8.1.1: у отдела и @канал — плашка со значком вместо лица и пояснение обычным шрифтом.
  it('draws a department and @channel with a plate and a plain description, not a face', async () => {
    const user = userEvent.setup();
    render(<Composer options={MIXED} groups={GROUPS} />);
    await typeMention(user);

    const [person, , department, , channel] = screen.getAllByRole('option');
    expect(person?.querySelector(`.${avatarClassNames.size26}`)).not.toBeNull();
    expect(person?.querySelector(`.${mentionSuggestClassNames.plate}`)).toBeNull();
    for (const row of [department, channel]) {
      expect(row?.querySelector(`.${avatarClassNames.size26}`)).toBeNull();
      expect(row?.querySelector(`.${mentionSuggestClassNames.plate} svg`)).not.toBeNull();
    }
    expect(department?.querySelector(`.${mentionSuggestClassNames.description}`)).toHaveTextContent(
      'увидят 5 из 6',
    );
    expect(channel?.querySelector(`.${mentionSuggestClassNames.hint}`)).toBeNull();
    expect(channel).toHaveAccessibleName(expect.stringContaining('уведомит 11 человек'));
  });

  // Отдел и @канал различимы с первого взгляда: значок отдела — не значок беседы.
  it('draws different icons for a department and for @channel', async () => {
    const user = userEvent.setup();
    render(<Composer options={MIXED} groups={GROUPS} />);
    await typeMention(user);

    const icon = (row: HTMLElement | undefined) =>
      row?.querySelector(`.${mentionSuggestClassNames.plate} svg`)?.innerHTML;
    const [, , department, otherDepartment, channel] = screen.getAllByRole('option');
    expect(icon(department)).toBeTruthy();
    expect(icon(department)).toBe(icon(otherDepartment));
    expect(icon(channel)).toBeTruthy();
    expect(icon(channel)).not.toBe(icon(department));
  });

  // AMBT-699, CH-8.1.1…8.1.5: ширина кадра — по явному `fixedWidth`, а не по группам:
  // запрос и ЛС идут плоским списком, а панель у них те же 340.
  it('fixes the panel at 340 by fixedWidth, with groups or without', async () => {
    const user = userEvent.setup();
    const panelWidth = (): string | undefined =>
      document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`)?.style.width;
    const flat = render(<Composer presentation="panel" options={MIXED} fixedWidth />);
    await typeMention(user);
    expect(panelWidth()).toBe('340px');
    flat.unmount();

    const grouped = render(
      <Composer presentation="panel" options={MIXED} groups={GROUPS} fixedWidth />,
    );
    await typeMention(user);
    expect(panelWidth()).toBe('340px');
    grouped.unmount();

    // Без `fixedWidth` — по содержимому, и с группами тоже.
    render(<Composer presentation="panel" options={MIXED} groups={GROUPS} />);
    await typeMention(user);
    expect(panelWidth()).toBe('');
  });

  // AMBT-702, WikiEditBits: панель «@» вики — `width:290px`; число в `fixedWidth` — своя ширина.
  it('fixes the panel at the given width in pixels, 290 for the wiki', async () => {
    const user = userEvent.setup();
    const panelWidth = (): string | undefined =>
      document.querySelector<HTMLElement>(`.${mentionSuggestClassNames.root}`)?.style.width;
    const wiki = render(<Composer presentation="panel" options={MIXED} fixedWidth={290} />);
    await typeMention(user);
    expect(panelWidth()).toBe('290px');
    wiki.unmount();

    // `false` и ноль — по содержимому, как без пропа.
    const off = render(<Composer presentation="panel" options={MIXED} fixedWidth={false} />);
    await typeMention(user);
    expect(panelWidth()).toBe('');
    off.unmount();

    render(<Composer presentation="panel" options={MIXED} fixedWidth={0} />);
    await typeMention(user);
    expect(panelWidth()).toBe('');
  });

  it('hands the chosen option over with its kind', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Composer options={MIXED} groups={GROUPS} onSelect={onSelect} />);
    await typeMention(user);

    await user.click(screen.getByRole('option', { name: /@Бэкенд/ }));
    expect(onSelect).toHaveBeenLastCalledWith(
      expect.objectContaining({ value: 'd-be', kind: 'department' }),
    );
  });

  // Выбор стрелками идёт по строкам всех групп: заголовок в круг не входит.
  it('walks the arrows through the rows of every group', async () => {
    const user = userEvent.setup();
    render(<Composer options={MIXED} groups={GROUPS} />);
    await typeMention(user);

    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('option', { name: /@Бэкенд/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('option', { name: /@канал/ })).toHaveAttribute('aria-selected', 'true');
  });

  // CH-8.1.1, 8.1.5: клавиши — подпись панели от 768; на листе (375, CH-8.1.6) клавиатуры нет.
  it('shows the keys line under the list of the panel only', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <Composer
        options={MIXED}
        presentation="panel"
        keysHint="↑↓ выбрать · ↵ вставить · Esc закрыть"
      />,
    );
    await typeMention(user);
    const keys = screen.getByText('↑↓ выбрать · ↵ вставить · Esc закрыть');
    expect(keys).toHaveClass(mentionSuggestClassNames.keys);
    expect(keys).toHaveAttribute('aria-hidden', 'true');
    expect(keys.previousElementSibling?.getAttribute('role')).toBe('status');
    unmount();
    cleanup();

    render(
      <Composer
        options={MIXED}
        presentation="sheet"
        keysHint="↑↓ выбрать · ↵ вставить · Esc закрыть"
      />,
    );
    await typeMention(userEvent.setup());
    expect(screen.queryByText('↑↓ выбрать · ↵ вставить · Esc закрыть')).toBeNull();
  });

  // Под списком строка клавиш: прокручивается список, а не вся панель — строка остаётся на виду.
  it('scrolls the list, not the panel, while the keys line is under it', async () => {
    const user = userEvent.setup();
    render(<Composer options={MIXED} keysHint="↑↓ выбрать" />);
    await typeMention(user);

    expect(screen.getByRole('listbox')).toHaveClass(mentionSuggestClassNames.listScroll);
    cleanup();

    render(<Composer options={MIXED} />);
    await typeMention(userEvent.setup());
    expect(screen.getByRole('listbox')).not.toHaveClass(mentionSuggestClassNames.listScroll);
  });

  it('has no keys line without a hint, and none over an empty list', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Composer options={MIXED} />);
    await typeMention(user);
    expect(document.querySelector(`.${mentionSuggestClassNames.keys}`)).toBeNull();

    rerender(<Composer options={[]} keysHint="↑↓ выбрать" />);
    expect(document.querySelector(`.${mentionSuggestClassNames.keys}`)).toBeNull();
  });

  // CH-8.1.3: «Никого не нашли» с пояснением — заголовок и строка под ним, одним живым регионом.
  it('adds the description under the empty line, inside the live region', async () => {
    const user = userEvent.setup();
    render(
      <Composer
        options={[]}
        emptyText="Никого не нашли"
        emptyDescription="Подсказываются только те, кто видит канал."
      />,
    );
    await typeMention(user);

    const status = await screen.findByRole('status');
    expect(status).toHaveClass(
      mentionSuggestClassNames.status,
      mentionSuggestClassNames.statusRich,
    );
    expect(status.querySelector(`.${mentionSuggestClassNames.statusTitle}`)).toHaveTextContent(
      'Никого не нашли',
    );
    expect(status).toHaveTextContent('Подсказываются только те, кто видит канал.');
  });

  it('keeps the empty line single without a description', async () => {
    const user = userEvent.setup();
    render(<Composer options={[]} emptyText="Никого не нашли" />);
    await typeMention(user);

    const status = await screen.findByRole('status');
    expect(status).not.toHaveClass(mentionSuggestClassNames.statusRich);
    expect(status.querySelector(`.${mentionSuggestClassNames.statusTitle}`)).toBeNull();
  });
});
