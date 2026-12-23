import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { MentionOption } from '../../../core';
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
  props: { profile?: RichTextProfile; grouped?: boolean; options?: MentionOption[] } = {},
) => {
  const onChange = vi.fn();
  render(
    <RichTextEditor
      content={EMPTY}
      label="Сообщение"
      profile={props.profile ?? 'chat'}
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
});
