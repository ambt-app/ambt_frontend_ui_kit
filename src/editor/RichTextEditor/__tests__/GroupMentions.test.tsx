import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Editor } from '@tiptap/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkRichTextDocument, type RichTextJSON } from '../../../core/RichText';
import { createRichTextExtensions } from '../extensions';
import { parseRichTextMarkdown } from '../markdown/parse';
import type { RichTextDocument } from '../model/types';
import { RichTextEditor } from '../RichTextEditor';

/**
 * Групповые упоминания в редакторе (ADR-104, решение 1; CH-8.3; AMBT-695): узлы `departmentMention` и
 * `channelMention` — только профиль `chat`. Форма `getJSON` — фикстура `chat/group_mentions.json` из
 * `ambt_proto` (proto#73).
 */
const DEPARTMENT = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c22';
const PERSON = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
const FIXTURE = JSON.parse(
  readFileSync(join(process.cwd(), 'src/editor/fixtures/chat/group_mentions.json'), 'utf8'),
) as RichTextDocument;

const field = (): HTMLElement => screen.getByRole('textbox', { name: 'Сообщение' });

describe('RichTextEditor — group mentions: schema', () => {
  const editors: Editor[] = [];
  afterEach(() => {
    for (const editor of editors.splice(0)) {
      editor.destroy();
    }
  });
  const open = (profile: 'wiki' | 'tracker' | 'chat', content?: RichTextDocument): Editor => {
    const editor = new Editor({
      element: document.createElement('div'),
      extensions: createRichTextExtensions({ profile, mention: { current: null } }),
      content,
    });
    editors.push(editor);
    return editor;
  };

  it('has both nodes in the chat and in no other profile', () => {
    expect(Object.keys(open('chat').schema.nodes)).toEqual(
      expect.arrayContaining(['departmentMention', 'channelMention']),
    );
    for (const profile of ['wiki', 'tracker'] as const) {
      const names = Object.keys(open(profile).schema.nodes);
      expect(names).not.toContain('departmentMention');
      expect(names).not.toContain('channelMention');
    }
  });

  it('gives back the shared fixture as it was, by value', () => {
    const editor = open('chat', FIXTURE);
    const json = editor.getJSON() as RichTextJSON;

    expect(json).toEqual(FIXTURE);
    expect(checkRichTextDocument(json, { profile: 'chat' })).toEqual([]);
  });

  it('copies the nodes as the tokens of the server Markdown', () => {
    const editor = open('chat', FIXTURE);
    const text = editor.getText({ blockSeparator: '\n' });

    expect(text).toContain('@[channel], выкладка в 18:00.');
    expect(text).toContain(`@[dept:${DEPARTMENT}] и @[${PERSON}]`);
  });

  it('reads the node back from the copied HTML and drops a foreign id', () => {
    const editor = open('chat');
    editor.commands.setContent(
      `<p><span data-department-id="${DEPARTMENT}">@[dept:${DEPARTMENT}]</span> ` +
        '<span data-department-id="1">@[dept:1]</span> <span data-channel-mention>@[channel]</span></p>',
    );

    const nodes = (editor.getJSON().content?.[0]?.content ?? []).map((node) => node.type);
    expect(nodes.filter((type) => type === 'departmentMention')).toHaveLength(1);
    expect(nodes.filter((type) => type === 'channelMention')).toHaveLength(1);
  });
});

describe('RichTextEditor — group mentions: chips', () => {
  const resolveDepartment = (id: string) =>
    id === DEPARTMENT ? { label: 'Бэкенд', ariaLabel: 'Участники отдела: Бэкенд' } : null;

  it('draws the department, the deleted one and @channel in the reading', async () => {
    render(
      <RichTextEditor
        content={FIXTURE}
        profile="chat"
        label="Сообщение"
        editable={false}
        resolveDepartment={resolveDepartment}
        labels={{ channelMention: 'канал', deletedDepartment: 'Удалённый отдел' }}
      />,
    );

    expect(await screen.findByText('@Бэкенд')).toBeInTheDocument();
    expect(field()).toHaveTextContent('@канал, выкладка в 18:00.');
    // Отдела нет у резолвера — «@Удалённый отдел», на --s2, не кнопка.
    const gone = screen.getByText('@Удалённый отдел');
    expect(gone).toHaveClass('ambt-rich-text__mention--former');
    expect(screen.getByText('@канал')).not.toHaveClass('ambt-rich-text__mention--link');
  });

  it('opens the department list from the chip: the id and the chip itself', async () => {
    const onOpenDepartment = vi.fn();
    render(
      <RichTextEditor
        content={FIXTURE}
        profile="chat"
        label="Сообщение"
        editable={false}
        resolveDepartment={resolveDepartment}
        onOpenDepartment={onOpenDepartment}
      />,
    );

    const chip = await screen.findByRole('button', { name: 'Участники отдела: Бэкенд' });
    await userEvent.click(chip);

    expect(onOpenDepartment).toHaveBeenCalledWith(DEPARTMENT, chip);
    // Удалённый отдел и @канал — не кнопки.
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  // CH-8.3.1: заливка «меня» — и в чтении, и в правке сообщения, как в RichTextView.
  it('fills the mention of me, in reading and while editing, and only for a person who stayed', async () => {
    const content: RichTextDocument = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'mention', attrs: { id: PERSON } }] }],
    };
    const view = (
      person: { label: string; former?: boolean; self?: boolean },
      editable: boolean,
    ) => (
      <RichTextEditor
        content={content}
        profile="chat"
        label="Сообщение"
        editable={editable}
        resolvePerson={() => person}
      />
    );

    for (const editable of [false, true]) {
      const { unmount } = render(view({ label: 'К. Кузнецова', self: true }, editable));
      expect(await screen.findByText('@К. Кузнецова')).toHaveClass('ambt-rich-text__mention--self');
      unmount();
    }

    const { unmount } = render(view({ label: 'Т. Алиев' }, false));
    expect(await screen.findByText('@Т. Алиев')).not.toHaveClass('ambt-rich-text__mention--self');
    unmount();

    render(view({ label: 'x', former: true, self: true }, false));
    expect(await screen.findByText('@Former member')).not.toHaveClass(
      'ambt-rich-text__mention--self',
    );
  });

  it('keeps the chips as text while editing unless links are on', async () => {
    const onOpenDepartment = vi.fn();
    const { unmount } = render(
      <RichTextEditor
        content={FIXTURE}
        profile="chat"
        label="Сообщение"
        resolveDepartment={resolveDepartment}
        onOpenDepartment={onOpenDepartment}
      />,
    );
    expect(await screen.findByText('@Бэкенд')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Бэкенд/ })).toBeNull();
    unmount();

    render(
      <RichTextEditor
        content={FIXTURE}
        profile="chat"
        label="Сообщение"
        resolveDepartment={resolveDepartment}
        onOpenDepartment={onOpenDepartment}
        linksWhileEditing
      />,
    );
    expect(await screen.findByRole('button', { name: /Бэкенд/ })).toBeInTheDocument();
  });

  it('shows the department under a link as text, without a nested button', async () => {
    const linked: RichTextDocument = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'departmentMention',
              attrs: { id: DEPARTMENT },
              marks: [{ type: 'link', attrs: { href: 'https://ambt.app' } }],
            },
          ],
        },
      ],
    };
    render(
      <RichTextEditor
        content={linked}
        profile="chat"
        label="Сообщение"
        editable={false}
        resolveDepartment={resolveDepartment}
        onOpenDepartment={vi.fn()}
      />,
    );

    expect(await screen.findByRole('link', { name: '@Бэкенд' })).toHaveAttribute(
      'href',
      'https://ambt.app',
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('parseRichTextMarkdown — group mentions', () => {
  const doc = (...content: RichTextJSON[]): RichTextJSON => ({
    type: 'doc',
    content: [{ type: 'paragraph', content }],
  });
  const text = (value: string): RichTextJSON => ({ type: 'text', text: value });
  const knows = { knowsDepartment: (id: string) => id === DEPARTMENT, channelMention: true };

  it('turns both tokens into nodes in the chat', () => {
    expect(parseRichTextMarkdown(`@[channel], @[dept:${DEPARTMENT}]!`, knows)).toEqual(
      doc(
        { type: 'channelMention' },
        text(', '),
        { type: 'departmentMention', attrs: { id: DEPARTMENT } },
        text('!'),
      ),
    );
  });

  it('keeps the mark of the token on the node', () => {
    expect(parseRichTextMarkdown(`**@[dept:${DEPARTMENT}]** *@[channel]*`, knows)).toEqual(
      doc(
        { type: 'departmentMention', attrs: { id: DEPARTMENT }, marks: [{ type: 'bold' }] },
        text(' '),
        { type: 'channelMention', marks: [{ type: 'italic' }] },
      ),
    );
  });

  it('keeps a stranger department, and everything outside the chat, as text', () => {
    const other = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c99';
    expect(parseRichTextMarkdown(`@[dept:${other}]`, knows)).toEqual(doc(text(`@[dept:${other}]`)));
    expect(parseRichTextMarkdown(`@[channel] @[dept:${DEPARTMENT}]`, {})).toEqual(
      doc(text(`@[channel] @[dept:${DEPARTMENT}]`)),
    );
  });

  it('keeps a wrong, escaped or caption token as text', () => {
    expect(parseRichTextMarkdown('@[Channel] @[channel ] @[dept:42]', knows)).toEqual(
      doc(text('@[Channel] @[channel ] @[dept:42]')),
    );
    expect(parseRichTextMarkdown('\\@[channel]', knows)).toEqual(doc(text('@[channel]')));
    const caption = parseRichTextMarkdown(`[@[channel]](https://ambt.dev)`, knows);
    expect(JSON.stringify(caption)).not.toContain('channelMention');
  });
});
