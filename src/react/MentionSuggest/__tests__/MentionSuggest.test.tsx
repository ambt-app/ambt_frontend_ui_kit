import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { avatarClassNames, type MentionOption, mentionSuggestClassNames } from '../../../core';
import { MentionSuggest } from '../MentionSuggest';
import type { MentionSuggestProps } from '../model/types';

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
