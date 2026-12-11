import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { avatarClassNames, type MemberCandidate, memberPickerClassNames } from '../../../core';
import { MemberPicker } from '../MemberPicker';
import { MemberRow } from '../MemberRow';

const CANDIDATES: MemberCandidate[] = [
  { kind: 'user', id: 'u1', name: 'Д. Соколова', note: 'd.sokolova@taiga.team' },
  { kind: 'department', id: 'd1', name: 'Эксплуатация', note: 'Отдел · 2 чел.', added: true },
  { kind: 'department', id: 'd2', name: 'Разработка', note: 'Отдел · 3 чел.' },
  { kind: 'user', id: 'u2', name: 'Е. Васильева', note: 'e.vasilieva@taiga.team', added: true },
];

const ROLES = [
  { value: 'viewer', label: 'Читает', hint: 'Видит доску и задачи' },
  { value: 'editor', label: 'Правит', hint: 'Создаёт и правит задачи' },
];

const LABELS = {
  add: '+ Добавить',
  field: 'Добавить человека или отдел',
  placeholder: 'Человек или отдел',
  results: 'Найденные люди и отделы',
  departments: 'Отделы',
  people: 'Люди',
  added: 'уже в списке',
  empty: 'Никого не нашли',
  loading: 'Загрузка…',
  role: 'Роль для добавленных',
};

describe('MemberPicker (WK-28.5, NF-31.3)', () => {
  it('opens from the button, searches and picks with arrows and Enter', async () => {
    const onPick = vi.fn();
    const onQueryChange = vi.fn();
    const user = userEvent.setup();
    render(
      <MemberPicker
        presentation="panel"
        candidates={CANDIDATES}
        onPick={onPick}
        onQueryChange={onQueryChange}
        labels={LABELS}
        hint="Новый участник получает роль «Читает»"
      />,
    );
    await user.click(screen.getByRole('button', { name: '+ Добавить' }));
    const field = screen.getByRole('combobox', { name: 'Добавить человека или отдел' });
    expect(field).toHaveFocus();
    await user.type(field, 'ра');
    expect(onQueryChange).toHaveBeenLastCalledWith('ра');
    const list = screen.getByRole('listbox', { name: 'Найденные люди и отделы' });
    const options = within(list).getAllByRole('option');
    // Отделы первыми; «Эксплуатация» уже в списке — подсветка на «Разработке».
    expect(options.map((o) => o.querySelector('.ambt-member-picker__name')?.textContent)).toEqual([
      'Эксплуатация',
      'Разработка',
      'Д. Соколова',
      'Е. Васильева',
    ]);
    expect(options[0]).toHaveAttribute('aria-disabled', 'true');
    expect(options[0]).toHaveTextContent('уже в списке');
    expect(field).toHaveAttribute('aria-activedescendant', options[1]?.id);
    await user.keyboard('{ArrowDown}');
    expect(field).toHaveAttribute('aria-activedescendant', options[2]?.id);
    await user.keyboard('{ArrowDown}');
    // Е. Васильева уже в списке — по кругу на «Разработку».
    expect(field).toHaveAttribute('aria-activedescendant', options[1]?.id);
    await user.keyboard('{Enter}');
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'd2' }), undefined);
    // Закрылся и сбросил набранное.
    expect(screen.getByRole('button', { name: '+ Добавить' })).toBeInTheDocument();
    expect(onQueryChange).toHaveBeenLastCalledWith('');
  });

  it('groups departments and people and passes the chosen role', async () => {
    const onPick = vi.fn();
    const user = userEvent.setup();
    render(
      <MemberPicker
        presentation="panel"
        open
        grouped
        roles={ROLES}
        candidates={CANDIDATES}
        onPick={onPick}
        labels={LABELS}
      />,
    );
    const list = screen.getByRole('listbox');
    expect(within(list).getByText('Отделы')).toBeInTheDocument();
    expect(within(list).getByText('Люди')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Роль для добавленных' })).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /Эксплуатация/ }));
    expect(onPick).not.toHaveBeenCalled();
    await user.click(screen.getByRole('option', { name: /Д\. Соколова/ }));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'u1' }), 'viewer');
  });

  it('closes on Escape without letting it out', async () => {
    const outer = vi.fn();
    const user = userEvent.setup();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: ловим всплытие Esc в тесте
      <div onKeyDown={outer}>
        <MemberPicker
          presentation="panel"
          candidates={CANDIDATES}
          onPick={vi.fn()}
          labels={LABELS}
        />
      </div>,
    );
    await user.click(screen.getByRole('button', { name: '+ Добавить' }));
    outer.mockClear();
    await user.keyboard('{Escape}');
    expect(outer).not.toHaveBeenCalled();
    expect(screen.queryByRole('combobox', { name: 'Добавить человека или отдел' })).toBeNull();
  });

  it('shows loading, empty and failure states', async () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <MemberPicker
        presentation="panel"
        open
        loading
        candidates={[]}
        onPick={vi.fn()}
        labels={LABELS}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Загрузка…');
    rerender(
      <MemberPicker presentation="panel" open candidates={[]} onPick={vi.fn()} labels={LABELS} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Никого не нашли');
    rerender(
      <MemberPicker
        presentation="panel"
        open
        error
        onRetry={onRetry}
        candidates={CANDIDATES.slice(0, 1)}
        onPick={vi.fn()}
        labels={{ ...LABELS, failed: 'Не удалось найти', retry: 'Повторить' }}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Не удалось найти');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalled();
    expect(screen.getByRole('option', { name: /Д\. Соколова/ })).toBeInTheDocument();
  });
});

describe('MemberPicker — review fixes', () => {
  it('returns focus to the add button after Escape and after a pick', async () => {
    const user = userEvent.setup();
    render(
      <MemberPicker
        presentation="panel"
        candidates={CANDIDATES}
        onPick={vi.fn()}
        labels={LABELS}
      />,
    );
    await user.click(screen.getByRole('button', { name: '+ Добавить' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: '+ Добавить' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: '+ Добавить' }));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: '+ Добавить' })).toHaveFocus();
  });

  it('keeps the highlight when the same candidates come in a new array', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <MemberPicker
        presentation="panel"
        open
        candidates={CANDIDATES}
        onPick={vi.fn()}
        labels={LABELS}
      />,
    );
    const field = screen.getByRole('combobox', { name: 'Добавить человека или отдел' });
    await user.click(field);
    await user.keyboard('{ArrowDown}');
    const before = field.getAttribute('aria-activedescendant');
    rerender(
      <MemberPicker
        presentation="panel"
        open
        candidates={[...CANDIDATES]}
        onPick={vi.fn()}
        labels={LABELS}
      />,
    );
    expect(field).toHaveAttribute('aria-activedescendant', before ?? '');
  });

  it('names the groups for screen readers', () => {
    render(
      <MemberPicker
        presentation="panel"
        open
        grouped
        candidates={CANDIDATES}
        onPick={vi.fn()}
        labels={LABELS}
      />,
    );
    const list = screen.getByRole('listbox');
    expect(within(list).getByRole('group', { name: 'Отделы' })).toBeInTheDocument();
    expect(within(list).getByRole('group', { name: 'Люди' })).toBeInTheDocument();
    const groups = within(list).getAllByRole('group');
    expect(within(groups[0] as HTMLElement).getAllByRole('option')).toHaveLength(2);
  });

  it('resets the query when the consumer closes a controlled picker', () => {
    const onQueryChange = vi.fn();
    const { rerender } = render(
      <MemberPicker
        presentation="panel"
        open
        candidates={[]}
        onQueryChange={onQueryChange}
        onPick={vi.fn()}
        labels={LABELS}
      />,
    );
    rerender(
      <MemberPicker
        presentation="panel"
        open={false}
        candidates={[]}
        onQueryChange={onQueryChange}
        onPick={vi.fn()}
        labels={LABELS}
      />,
    );
    expect(onQueryChange).toHaveBeenLastCalledWith('');
  });

  it('takes roles that arrive later', async () => {
    const onPick = vi.fn();
    const { rerender } = render(
      <MemberPicker
        presentation="panel"
        open
        candidates={CANDIDATES}
        onPick={onPick}
        labels={LABELS}
      />,
    );
    rerender(
      <MemberPicker
        presentation="panel"
        open
        roles={ROLES}
        candidates={CANDIDATES}
        onPick={onPick}
        labels={LABELS}
      />,
    );
    await userEvent.setup().click(screen.getByRole('option', { name: /Д\. Соколова/ }));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'u1' }), 'viewer');
  });
});

describe('MemberPicker — review kit#153 round 1', () => {
  it('closes only itself on Escape from the role select and from Retry', async () => {
    const outer = vi.fn();
    const user = userEvent.setup();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: ловим всплытие Esc в тесте
      <div onKeyDown={outer}>
        <MemberPicker
          presentation="panel"
          roles={ROLES}
          error
          onRetry={vi.fn()}
          candidates={CANDIDATES}
          onPick={vi.fn()}
          labels={{ ...LABELS, retry: 'Повторить' }}
        />
      </div>,
    );
    await user.click(screen.getByRole('button', { name: '+ Добавить' }));
    screen.getByRole('combobox', { name: 'Роль для добавленных' }).focus();
    outer.mockClear();
    await user.keyboard('{Escape}');
    expect(outer).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '+ Добавить' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: '+ Добавить' }));
    screen.getByRole('button', { name: 'Повторить' }).focus();
    outer.mockClear();
    await user.keyboard('{Escape}');
    expect(outer).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Повторить' })).toBeNull();
  });

  it('resets the query at once when the consumer unmounts it on close', async () => {
    const onQueryChange = vi.fn();
    const user = userEvent.setup();
    const Host = () => {
      const [open, setOpen] = useState(true);
      return open ? (
        <MemberPicker
          presentation="panel"
          open
          onOpenChange={setOpen}
          candidates={CANDIDATES}
          onQueryChange={onQueryChange}
          onPick={vi.fn()}
          labels={LABELS}
        />
      ) : null;
    };
    render(<Host />);
    await user.type(screen.getByRole('combobox', { name: 'Добавить человека или отдел' }), 'ра');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(onQueryChange).toHaveBeenLastCalledWith('');
    expect(onQueryChange.mock.calls.filter(([q]) => q === '')).toHaveLength(1);
  });
});

describe('MemberPicker — review kit#153 round 2', () => {
  it('scrolls the active option into view while walking with arrows', async () => {
    const scroll = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scroll;
    try {
      const many: MemberCandidate[] = Array.from({ length: 30 }, (_, i) => ({
        kind: 'user',
        id: `u${i}`,
        name: `Человек ${i}`,
      }));
      const user = userEvent.setup();
      render(
        <MemberPicker
          presentation="panel"
          open
          candidates={many}
          onPick={vi.fn()}
          labels={LABELS}
        />,
      );
      const field = screen.getByRole('combobox', { name: 'Добавить человека или отдел' });
      await user.click(field);
      scroll.mockClear();
      await user.keyboard('{ArrowDown}{ArrowDown}');
      const active = document.getElementById(field.getAttribute('aria-activedescendant') ?? '');
      expect(active).toHaveTextContent('Человек 2');
      expect(scroll).toHaveBeenLastCalledWith({ block: 'nearest' });
      expect(scroll.mock.contexts.at(-1)).toBe(active);
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });
});

describe('MemberRow (WK-28, NF-31.2)', () => {
  it('changes the role and removes the member', async () => {
    const onRemove = vi.fn();
    render(
      <ul>
        <MemberRow
          presentation="panel"
          kind="user"
          name="Е. Васильева"
          note="e.vasilieva@taiga.team"
          roleValue="editor"
          roles={ROLES}
          roleLabel="Роль: Е. Васильева"
          onRoleChange={vi.fn()}
          onRemove={onRemove}
          removeLabel="Убрать «Е. Васильева» из доступа к доске"
          labels={{ remove: 'Убрать' }}
        />
      </ul>,
    );
    expect(screen.getByRole('combobox', { name: 'Роль: Е. Васильева' })).toBeInTheDocument();
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Убрать «Е. Васильева» из доступа к доске' }));
    expect(onRemove).toHaveBeenCalled();
  });

  it('offers only removal for a deleted department and a cross on 375', () => {
    render(
      <ul>
        <MemberRow
          presentation="sheet"
          kind="department"
          gone
          name="Удалённый отдел"
          note="Отдел удалён — строка ничего не открывает"
          roles={ROLES}
          onRemove={vi.fn()}
          removeLabel="Убрать «Удалённый отдел» из доступа к доске"
        />
      </ul>,
    );
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Убрать «Удалённый отдел» из доступа к доске' }),
    ).toHaveTextContent('');
  });

  it('shows the role as a word when read-only and disables removal while resolving', () => {
    const { rerender } = render(
      <ul>
        <MemberRow
          presentation="panel"
          kind="user"
          name="Т. Алиев"
          roleValue="viewer"
          roles={ROLES}
          readOnly
        />
      </ul>,
    );
    expect(screen.getByText('Читает')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    rerender(
      <ul>
        <MemberRow
          presentation="panel"
          kind="user"
          name="…"
          resolving
          roleValue="viewer"
          roles={ROLES}
          onRemove={vi.fn()}
          labels={{ remove: 'Убрать' }}
        />
      </ul>,
    );
    expect(screen.getByRole('button', { name: 'Убрать' })).toBeDisabled();
  });
});

// NF-33.4 (ADR-093, р. 7, 12): метка «Гость» — Badge neutral после имени; в строке
// на 375 — значок «Г» у плашки, в выдаче пикера — словом и на 375.
describe('MemberPicker and MemberRow — guest badge', () => {
  const GUEST: MemberCandidate = {
    kind: 'user',
    id: 'g1',
    name: 'А. Морозов',
    note: 'a.morozov@severstroy.ru',
    badge: 'Гость',
  };

  it.each(['panel', 'sheet'] as const)(
    'shows the badge after a candidate name (%s)',
    async (presentation) => {
      render(
        <MemberPicker
          open
          presentation={presentation}
          candidates={[GUEST, CANDIDATES[0] as MemberCandidate]}
          onPick={vi.fn()}
          labels={LABELS}
        />,
      );
      const guest = screen.getByRole('option', { name: /А. Морозов/ });
      expect(guest).toHaveAccessibleName(expect.stringContaining('Гость'));
      const line = guest.querySelector(`.${memberPickerClassNames.nameLine}`) as HTMLElement;
      expect(line.firstElementChild).toHaveClass(memberPickerClassNames.name);
      expect(line.lastElementChild).toHaveClass('ambt-badge', 'ambt-badge--neutral');
      expect(line.lastElementChild).toHaveTextContent('Гость');
      expect(
        screen.getByRole('option', { name: /Д. Соколова/ }).querySelector('.ambt-badge'),
      ).toBeNull();
    },
  );

  it('shows the badge as a word in a row on the desktop', () => {
    render(
      <ul>
        <MemberRow presentation="panel" kind="user" name="А. Морозов" badge="Гость" badgeMark="Г" />
      </ul>,
    );
    const row = screen.getByRole('listitem');
    const line = row.querySelector(`.${memberPickerClassNames.rowNameLine}`) as HTMLElement;
    expect(line.firstElementChild).toHaveClass(memberPickerClassNames.rowName);
    expect(line.lastElementChild).toHaveClass('ambt-badge', 'ambt-badge--neutral');
    expect(row.querySelector(`.${memberPickerClassNames.rowMark}`)).toBeNull();
  });

  it('folds the badge into a mark at the plate on 375', () => {
    render(
      <ul>
        <MemberRow presentation="sheet" kind="user" name="А. Морозов" badge="Гость" badgeMark="Г" />
      </ul>,
    );
    const row = screen.getByRole('listitem');
    expect(row.querySelector('.ambt-badge')).toBeNull();
    const mark = screen.getByRole('img', { name: 'Гость' });
    expect(mark).toHaveClass(memberPickerClassNames.rowMark);
    expect(mark).toHaveTextContent('Г');
    expect(mark).toHaveAttribute('title', 'Гость');
    expect(mark.parentElement).toHaveClass(memberPickerClassNames.rowAvatar);
    expect(mark.previousElementSibling).toHaveClass(memberPickerClassNames.badge);
  });

  it('keeps the word on 375 without a mark letter and draws nothing without a badge', () => {
    render(
      <ul>
        <MemberRow presentation="sheet" kind="user" name="А. Морозов" badge="Гость" />
        <MemberRow presentation="sheet" kind="user" name="Т. Алиев" badgeMark="Г" />
      </ul>,
    );
    const [guest, member] = screen.getAllByRole('listitem');
    expect(guest?.querySelector('.ambt-badge--neutral')).toHaveTextContent('Гость');
    expect(screen.queryByRole('img', { name: 'Гость' })).toBeNull();
    expect(member?.querySelector('.ambt-badge')).toBeNull();
    expect(member?.querySelector(`.${memberPickerClassNames.rowAvatar}`)).toBeNull();
    expect(member?.querySelector(`.${memberPickerClassNames.rowNameLine}`)).toBeNull();
  });
});

// AMBT-481: плашка человека — кит-Avatar; фото по avatarSrc, инициалы — откат.
describe('MemberBadge — Avatar with a photo', () => {
  it('shows a candidate photo at 24 and keeps the department icon', async () => {
    const user = userEvent.setup();
    render(
      <MemberPicker
        presentation="panel"
        candidates={[
          { ...(CANDIDATES[0] as MemberCandidate), avatarSrc: '/a/ds.webp' },
          CANDIDATES[2] as MemberCandidate,
        ]}
        onPick={vi.fn()}
        labels={LABELS}
      />,
    );
    await user.click(screen.getByRole('button', { name: '+ Добавить' }));

    const person = screen.getByRole('option', { name: /Д. Соколова/ });
    const plate = person.querySelector(`.${memberPickerClassNames.badge}`) as HTMLElement;
    expect(plate).toHaveClass(avatarClassNames.root, avatarClassNames.size24);
    expect(plate.querySelector('img')).toHaveAttribute('src', '/a/ds.webp');
    const department = screen.getByRole('option', { name: /Разработка/ });
    expect(department.querySelector(`.${avatarClassNames.root}`)).toBeNull();
    expect(
      department.querySelector(`.${memberPickerClassNames.badgeDepartment} svg`),
    ).not.toBeNull();
  });

  it('falls back to the initials in a row and hides a gone member photo', () => {
    render(
      <ul>
        <MemberRow kind="user" name="Т. Алиев" avatarSrc="/a/ta.webp" />
        <MemberRow kind="user" name="Бывший участник" initials="БУ" avatarSrc="/a/x.webp" gone />
        <MemberRow kind="user" name="Е. Васильева" />
      </ul>,
    );
    const [withPhoto, gone, plain] = screen
      .getAllByRole('listitem')
      .map((row) => row.querySelector(`.${memberPickerClassNames.badge}`) as HTMLElement);

    expect(withPhoto).toHaveClass(avatarClassNames.size28);
    const image = withPhoto?.querySelector('img') as HTMLImageElement;
    expect(image).toHaveAttribute('src', '/a/ta.webp');
    fireEvent.error(image);
    expect(withPhoto?.querySelector('img')).toBeNull();
    expect(withPhoto).toHaveTextContent('ТА');

    expect(gone?.querySelector('img')).toBeNull();
    expect(gone).toHaveTextContent('БУ');
    expect(plain?.querySelector('img')).toBeNull();
    expect(plain).toHaveAttribute('aria-hidden', 'true');
  });
});
