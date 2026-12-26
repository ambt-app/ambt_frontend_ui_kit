import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { MentionOption, SheetPresentation } from '../../../core';
import type { RichTextJSON, RichTextProfile } from '../../../core/RichText';
import type { RichTextDocument } from '../model/types';
import { RichTextEditor } from '../RichTextEditor';

/**
 * Подсказка «@» в чате: отдел и @канал рядом с людьми (AMBT-695, K7b; ADR-104, решение 1; CH-8.1).
 * Выбор ставит узел по виду пункта; группы «Люди / Отделы / Все» включает потребитель.
 */

/** Раскладки в jsdom нет: у каретки — один прямоугольник, чтобы подсказке было где встать. */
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
const layout = {
  rects: Range.prototype.getClientRects,
  rect: Range.prototype.getBoundingClientRect,
  point: document.elementFromPoint,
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
const PERSON = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
const DEPARTMENT = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c22';

const OPTIONS: MentionOption[] = [
  { value: PERSON, label: 'Д. Соколова', hint: 'd.sokolova@taiga.team', initials: 'ДС' },
  { value: DEPARTMENT, label: '@Бэкенд', kind: 'department', hint: 'увидят 5 из 6' },
  { value: 'channel', label: '@канал', kind: 'channel', hint: 'уведомит 11 человек' },
];

const field = (): HTMLElement => screen.getByRole('textbox', { name: 'Сообщение' });

const setup = (
  props: {
    profile?: RichTextProfile;
    grouped?: boolean;
    options?: MentionOption[];
    presentation?: SheetPresentation;
  } = {},
) => {
  const onChange = vi.fn();
  render(
    <RichTextEditor
      content={EMPTY}
      label="Сообщение"
      profile={props.profile ?? 'chat'}
      presentation={props.presentation}
      onChange={onChange}
      onMentionQuery={() => undefined}
      mentionOptions={props.options ?? OPTIONS}
      mentionGrouped={props.grouped}
      labels={{
        mentionList: 'Упомянуть',
        mentionGroupPeople: 'Люди',
        mentionGroupDepartments: 'Отделы',
        mentionGroupAll: 'Все',
        mentionKeys: '↑↓ выбрать · ↵ вставить · Esc закрыть',
        mentionEmpty: 'Никого не нашли',
        mentionEmptyHint: 'Подсказываются только те, кто видит канал.',
      }}
    />,
  );
  return onChange;
};

const lastDoc = (onChange: ReturnType<typeof vi.fn>): RichTextJSON =>
  onChange.mock.calls.at(-1)?.[0] as RichTextJSON;
const inline = (doc: RichTextJSON): RichTextJSON[] => doc.content?.[0]?.content ?? [];

describe('RichTextEditor — suggestion of departments and @channel', () => {
  it('puts the node of the option kind in place of the typed «@…»', async () => {
    const user = userEvent.setup();
    const onChange = setup();
    await user.click(field());

    // Выбор человека — как прежде.
    await user.keyboard('@со{Enter}');
    expect(inline(lastDoc(onChange)).map((node) => node.type)).toEqual(['mention', 'text']);

    await user.keyboard('@бэ{ArrowDown}{Enter}');
    expect(inline(lastDoc(onChange)).map((node) => node.type)).toEqual([
      'mention',
      'text',
      'departmentMention',
      'text',
    ]);
    expect(inline(lastDoc(onChange)).at(2)?.attrs).toEqual({ id: DEPARTMENT });

    // @канал — узел без атрибутов: `value` пункта в документ не попадает.
    await user.keyboard('@ка{ArrowDown}{ArrowDown}{Enter}');
    const channel = inline(lastDoc(onChange)).at(-2);
    expect(channel).toEqual({ type: 'channelMention' });
  });

  it('inserts nothing where the schema has no group nodes, and leaves the suggestion open', async () => {
    const user = userEvent.setup();
    const onChange = setup({ profile: 'wiki' });
    await user.click(field());

    await user.keyboard('@бэ{ArrowDown}{Enter}');
    // Узла нет в схеме wiki: в документ не попало ни узла, ни чужого `mention` с id отдела, а набранное
    // «@бэ» на месте — выбор ничего не заменил.
    expect(field()).toHaveTextContent('@бэ');
    expect(JSON.stringify(onChange.mock.calls.at(-1)?.[0] ?? '')).not.toContain(DEPARTMENT);
    expect(JSON.stringify(onChange.mock.calls.at(-1)?.[0] ?? '')).not.toContain(
      'departmentMention',
    );
  });

  // CH-8.1.1: заголовки групп — по включению потребителя; без него список плоский (CH-8.1.2).
  it('shows the group captions when the consumer asks for them, and a flat list otherwise', async () => {
    const user = userEvent.setup();
    const grouped = render(
      <RichTextEditor
        content={EMPTY}
        label="Сообщение 1"
        profile="chat"
        onMentionQuery={() => undefined}
        mentionOptions={OPTIONS}
        mentionGrouped
        labels={{
          mentionList: 'Упомянуть',
          mentionGroupPeople: 'Люди',
          mentionGroupDepartments: 'Отделы',
          mentionGroupAll: 'Все',
        }}
      />,
    );
    await user.click(screen.getByRole('textbox', { name: 'Сообщение 1' }));
    await user.keyboard('@');
    expect(screen.getByRole('group', { name: 'Люди' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Отделы' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Все' })).toBeInTheDocument();
    grouped.unmount();

    setup({ grouped: false });
    await user.click(field());
    await user.keyboard('@');
    expect(screen.getByRole('listbox', { name: 'Упомянуть' })).toBeInTheDocument();
    expect(screen.queryAllByRole('group')).toHaveLength(0);
  });

  // AMBT-699: панель чата — 340 и над набранным запросом, и над пустым «@» (CH-8.1.1, 8.1.2, 8.1.3).
  it('keeps the chat panel at 340 while a query is typed, and the tracker panel by content', async () => {
    const user = userEvent.setup();
    const panelWidth = (): string | undefined =>
      document.querySelector<HTMLElement>('.ambt-mention')?.style.width;
    const chat = render(
      <RichTextEditor
        content={EMPTY}
        label="Сообщение 1"
        profile="chat"
        onMentionQuery={() => undefined}
        mentionOptions={OPTIONS}
      />,
    );
    await user.click(screen.getByRole('textbox', { name: 'Сообщение 1' }));
    await user.keyboard('@');
    expect(panelWidth()).toBe('340px');
    await user.keyboard('со');
    expect(panelWidth()).toBe('340px');
    chat.unmount();

    render(
      <RichTextEditor
        content={EMPTY}
        label="Сообщение 2"
        profile="tracker"
        onMentionQuery={() => undefined}
        mentionOptions={OPTIONS}
      />,
    );
    await user.click(screen.getByRole('textbox', { name: 'Сообщение 2' }));
    await user.keyboard('@со');
    expect(document.querySelector('.ambt-mention')).not.toBeNull();
    expect(panelWidth()).toBe('');
  });

  // AMBT-702, WikiEditBits: панель «@» вики — 290 и над списком, и над «никого не нашли».
  it('keeps the wiki panel at 290 with a list and with none found', async () => {
    const user = userEvent.setup();
    const panelWidth = (): string | undefined =>
      document.querySelector<HTMLElement>('.ambt-mention')?.style.width;
    const wiki = (options: MentionOption[]) => (
      <RichTextEditor
        content={EMPTY}
        label="Страница"
        onMentionQuery={() => undefined}
        mentionOptions={options}
      />
    );
    const view = render(wiki(OPTIONS));
    await user.click(screen.getByRole('textbox', { name: 'Страница' }));
    await user.keyboard('@');
    expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
    expect(panelWidth()).toBe('290px');
    await user.keyboard('со');
    expect(panelWidth()).toBe('290px');

    // Потребитель ответил пустым списком — «никого не нашли», панель те же 290.
    view.rerender(wiki([]));
    await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(0));
    expect(document.querySelector('.ambt-mention')).not.toBeNull();
    expect(panelWidth()).toBe('290px');
  });

  it('draws the keys line from the labels, and the empty line with its description', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(field());
    await user.keyboard('@');
    expect(screen.getByText('↑↓ выбрать · ↵ вставить · Esc закрыть')).toBeInTheDocument();
  });

  it('shows the empty description from the labels', async () => {
    const user = userEvent.setup();
    setup({ options: [] });
    await user.click(field());
    await user.keyboard('@ив');
    expect(
      await screen.findByText('Подсказываются только те, кто видит канал.'),
    ).toBeInTheDocument();
  });

  // AMBT-707: на 375 лист у низа окна (WK-14.6, строки 52) — для редакторов с панелью-доком; у чата
  // панель над полем, как в кадрах CH-8.1.6 и CH-8.1.9 (строки 44).
  it('keeps the chat sheet over the field with 44 rows, not the docked sheet of the wiki', async () => {
    const user = userEvent.setup();
    const chat = render(
      <RichTextEditor
        content={EMPTY}
        label="Сообщение"
        profile="chat"
        presentation="sheet"
        onMentionQuery={() => undefined}
        mentionOptions={OPTIONS}
        mentionGrouped
      />,
    );
    await user.click(field());
    await user.keyboard('@');
    await waitFor(() => expect(screen.getAllByRole('option').length).toBeGreaterThan(0));
    const panel = document.querySelector('.ambt-mention');
    expect(panel).toHaveClass('ambt-mention--sheet');
    expect(panel).not.toHaveClass('ambt-mention--docked');
    chat.unmount();

    // Вики и трекер на листе — прежний, прижатый к низу (WK-14.6).
    for (const profile of ['wiki', 'tracker'] as const) {
      setup({ profile, presentation: 'sheet' });
      await user.click(field());
      await user.keyboard('@');
      await waitFor(() => expect(screen.getAllByRole('option').length).toBeGreaterThan(0));
      expect(document.querySelector('.ambt-mention')).toHaveClass('ambt-mention--docked');
      cleanup();
    }
  });

  // AMBT-707, CH-8.1.6: панель чата на 375 — по ряду «скрепка | поле | отправить», его передаёт потребитель.
  it('puts the chat sheet over the row the consumer passes', async () => {
    const user = userEvent.setup();
    const row = document.createElement('div');
    row.getBoundingClientRect = () =>
      ({ left: 16, top: 700, bottom: 748, right: 359, width: 343, height: 48 }) as DOMRect;
    document.body.append(row);
    render(
      <RichTextEditor
        content={EMPTY}
        label="Сообщение"
        profile="chat"
        presentation="sheet"
        mentionContainer={row}
        onMentionQuery={() => undefined}
        mentionOptions={OPTIONS}
      />,
    );
    await user.click(field());
    await user.keyboard('@');
    await waitFor(() => expect(screen.getAllByRole('option').length).toBeGreaterThan(0));
    const panel = document.querySelector<HTMLElement>('.ambt-mention');
    expect(panel?.style.left).toBe('16px');
    expect(panel?.style.width).toBe('343px');
    expect(panel?.style.bottom).toBe(`${window.innerHeight - 700 + 6}px`);
    row.remove();
  });
});
