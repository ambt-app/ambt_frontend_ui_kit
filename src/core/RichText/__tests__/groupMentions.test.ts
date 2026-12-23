import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkRichTextDocument,
  type RichTextJSON,
  richTextFromPlainText,
  richTextProjection,
} from '..';

/**
 * Групповые упоминания чата (ADR-104, решение 1; AMBT-695): `departmentMention` и `channelMention` —
 * узлы только профиля `chat`. Фикстуры — копия `doc/testdata` из `ambt_proto` (proto#73, P9).
 */
const DEPARTMENT = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c22';
const PERSON = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
const QUOTED = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c33';

const fixture = <T>(path: string): T =>
  JSON.parse(readFileSync(join(process.cwd(), 'src/editor/fixtures', path), 'utf8')) as T;
const p = (...content: RichTextJSON[]): RichTextJSON => ({ type: 'paragraph', content });
const doc = (...content: RichTextJSON[]): RichTextJSON => ({ type: 'doc', content });

describe('group mentions — profile', () => {
  const chat = fixture<RichTextJSON>('chat/group_mentions.json');

  it('passes the chat fixture in the chat profile', () => {
    expect(checkRichTextDocument(chat, { profile: 'chat' })).toEqual([]);
  });

  it('refuses both nodes outside the chat, with the path of each', () => {
    for (const profile of ['wiki', 'tracker'] as const) {
      expect(checkRichTextDocument(chat, { profile })).toEqual([
        { path: 'content[0].content[0]', construct: 'channelMention' },
        { path: 'content[0].content[2]', construct: 'departmentMention' },
        { path: 'content[1].content[0].content[0]', construct: 'departmentMention' },
      ]);
    }
  });

  it('prints the nodes as tokens in the projection', () => {
    expect(richTextProjection(chat)).toBe(
      `@[channel], выкладка в 18:00. @[dept:${DEPARTMENT}] и @[${PERSON}] — на связи.\n\n> @[dept:${QUOTED}]`,
    );
  });

  it('checks the id of a department and leaves the channel without attributes', () => {
    const issues = checkRichTextDocument(
      doc(
        p(
          { type: 'departmentMention', attrs: { id: DEPARTMENT.toUpperCase() } },
          { type: 'departmentMention', attrs: { id: DEPARTMENT, label: 'Бэкенд' } },
          { type: 'channelMention', attrs: { id: DEPARTMENT } },
          { type: 'channelMention', content: [{ type: 'text', text: 'x' }] },
        ),
      ),
      { profile: 'chat' },
    );
    expect(issues.map((issue) => issue.construct)).toEqual([
      'departmentMention.id',
      'departmentMention.label',
      'channelMention.id',
      'channelMention.content',
    ]);
  });

  it('allows a mark on both nodes, like on a person', () => {
    expect(
      checkRichTextDocument(
        doc(
          p(
            { type: 'channelMention', marks: [{ type: 'bold' }] },
            { type: 'departmentMention', attrs: { id: DEPARTMENT }, marks: [{ type: 'italic' }] },
          ),
        ),
        { profile: 'chat' },
      ),
    ).toEqual([]);
  });
});

describe('group mentions — projection twin', () => {
  const text = (value: string): RichTextJSON => ({ type: 'text', text: value });

  it('matches the shared fixture: typed tokens are neutralized', () => {
    const { doc: source, projection } = fixture<{ doc: RichTextJSON; projection: string }>(
      'tracker/projection/neutralize_group_mentions.json',
    );
    expect(richTextProjection(source)).toBe(projection);
    expect(projection).toBe(`@［channel] и @［dept:${DEPARTMENT}] — текст, а не узлы`);
  });

  it('neutralizes the typed token but not the node token next to it', () => {
    const projection = richTextProjection(
      doc(
        p(text('@[channel] '), { type: 'channelMention' }, text(` @[dept:${DEPARTMENT}] `), {
          type: 'departmentMention',
          attrs: { id: DEPARTMENT },
        }),
      ),
    );
    expect(projection).toBe(`@［channel] @[channel] @［dept:${DEPARTMENT}] @[dept:${DEPARTMENT}]`);
  });

  it('neutralizes a token typed in a code block too', () => {
    expect(
      richTextProjection(
        doc({
          type: 'codeBlock',
          content: [text(`@[channel]\n@[dept:${DEPARTMENT}]`)],
        }),
      ),
    ).toBe(`@［channel]\n@［dept:${DEPARTMENT}]`);
  });

  it('leaves a malformed token alone', () => {
    const source = `@[channel ] @[CHANNEL] @[dept:42] @[dept:${DEPARTMENT.toUpperCase()}]`;
    expect(richTextProjection(doc(p(text(source))))).toBe(source);
  });

  it('does not turn the tokens of a plain text into nodes: they are the chat profile only', () => {
    const converted = richTextFromPlainText(`@[channel] @[dept:${DEPARTMENT}]`);
    expect(JSON.stringify(converted)).not.toContain('Mention');
    expect(checkRichTextDocument(converted, { profile: 'tracker' })).toEqual([]);
  });
});
