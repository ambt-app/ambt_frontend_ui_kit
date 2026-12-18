import { describe, expect, it } from 'vitest';
import type { RichTextJSON } from '../model/types';
import {
  checkRichTextDocument,
  isPrintableRichText,
  isRichTextLinkHref,
  MAX_MESSAGE_REFS_PER_TEXT,
  MESSAGE_ID_PATTERN,
  RICH_TEXT_MAX_DEPTH,
} from '../schema';

const doc = (...content: RichTextJSON[]): RichTextJSON => ({ type: 'doc', content });
const p = (...content: RichTextJSON[]): RichTextJSON =>
  content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
const text = (value: string, marks?: RichTextJSON['marks']): RichTextJSON =>
  marks ? { type: 'text', text: value, marks } : { type: 'text', text: value };
const constructs = (value: RichTextJSON): string[] =>
  checkRichTextDocument(value).map((issue) => issue.construct);

const UUID = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
const cell = (type: string, attrs: Record<string, unknown> = {}, content = [p(text('x'))]) => ({
  type,
  attrs: { colspan: 1, rowspan: 1, colwidth: null, ...attrs },
  content,
});
const row = (...cells: RichTextJSON[]): RichTextJSON => ({ type: 'tableRow', content: cells });

describe('rich text schema (core)', () => {
  it('accepts links only to http(s) up to 2048 characters', () => {
    expect(isRichTextLinkHref('https://ambt.app/wiki/p/1')).toBe(true);
    expect(isRichTextLinkHref('http://x.dev')).toBe(true);
    expect(isRichTextLinkHref('javascript:alert(1)')).toBe(false);
    expect(isRichTextLinkHref('mailto:a@b.c')).toBe(false);
    expect(isRichTextLinkHref('https://x.dev/a b')).toBe(false);
    expect(isRichTextLinkHref(`https://x.dev/${'a'.repeat(2048)}`)).toBe(false);
    expect(isRichTextLinkHref(null)).toBe(false);
  });

  // Пробел Unicode и символ формата в адресе — отказ, как doc.ValidHrefOnWrite
  // (ADR-078, решение 6, «Обновлено 2026-12-11»; AMBT-460).
  it.each([
    ['RLO', 'https://example.com/\u202Egpj.exe'],
    ['LRI', 'https://example.com/a\u2066b'],
    ['NBSP', 'https://example.com/a\u00A0b'],
    ['ZWSP', 'https://example.com/a\u200Bb'],
    ['BOM', 'https://example.com/a\uFEFFb'],
  ])('refuses a link address with %s', (_, href) => {
    expect(isRichTextLinkHref(href)).toBe(false);
    const linked = doc(p(text('x', [{ type: 'link', attrs: { href } }])));
    for (const profile of ['wiki', 'tracker'] as const) {
      expect(checkRichTextDocument(linked, { profile })).toContainEqual({
        path: 'content[0].content[0].marks[0].attrs.href',
        construct: 'link.href',
      });
    }
  });

  // Табуляция — везде, перевод строки — только в коде; U+FFFD — нет
  // (правила текста Go и кита, ADR-078, решение 6).
  it('allows a tab anywhere and a new line only in code', () => {
    expect(isPrintableRichText('a\tb')).toBe(true);
    expect(isPrintableRichText('a\nb')).toBe(false);
    expect(isPrintableRichText('a\uFFFDb', true)).toBe(false);
    expect(isPrintableRichText('a\tb\nc', true)).toBe(true);
    expect(isPrintableRichText('a\u0007b', true)).toBe(false);
    expect(isPrintableRichText('a\u2028b')).toBe(false);
  });

  it('refuses a document that is not a doc, is empty or has a stray attribute', () => {
    expect(constructs({ type: 'paragraph' })).toEqual(['paragraph']);
    expect(constructs({ type: 'doc', content: [] })).toEqual(['doc.empty']);
    expect(constructs({ type: 'doc', attrs: { v: 1 }, content: [p()] })).toEqual(['doc.v']);
  });

  it('refuses nodes and marks outside the whitelist', () => {
    expect(constructs(doc({ type: 'callout' }))).toEqual(['callout']);
    expect(constructs(doc(p({ type: 'emoji' })))).toEqual(['emoji']);
    expect(constructs(doc(p(text('u', [{ type: 'underline' }]))))).toEqual(['underline']);
    expect(constructs(doc(p(text('b', [{ type: 'bold', attrs: { x: 1 } }]))))).toEqual([
      'bold.attrs',
    ]);
    expect(constructs(doc(p({ type: 'text', text: 'a', attrs: { x: 1 } })))).toEqual(['text.x']);
  });

  it('checks headings, text and marks', () => {
    expect(constructs(doc({ type: 'heading', attrs: { level: 4 }, content: [text('h')] }))).toEqual(
      ['heading.level'],
    );
    expect(constructs(doc(p(text(''))))).toEqual(['text.empty']);
    expect(constructs(doc(p(text('a\nb'))))).toEqual(['text.printable']);
    expect(constructs(doc(p(text('c', [{ type: 'code' }, { type: 'bold' }]))))).toEqual([
      'code+mark',
    ]);
    expect(
      constructs(
        doc(p(text('l', [{ type: 'link', attrs: { href: 'ftp://x', target: '_blank' } }]))),
      ),
    ).toEqual(['link.target', 'link.href']);
  });

  it('checks lists and checklists', () => {
    expect(constructs(doc({ type: 'bulletList', content: [] }))).toEqual(['bulletList.empty']);
    expect(constructs(doc({ type: 'bulletList', content: [{ type: 'paragraph' }] }))).toEqual([
      'paragraph',
    ]);
    expect(constructs(doc({ type: 'bulletList', content: [{ type: 'listItem' }] }))).toEqual([
      'listItem.empty',
    ]);
    expect(
      constructs(
        doc({
          type: 'orderedList',
          attrs: { start: -1, type: 'a' },
          content: [{ type: 'listItem', content: [p()] }],
        }),
      ),
    ).toEqual(['orderedList.type', 'orderedList.start']);
    expect(
      constructs(
        doc({
          type: 'orderedList',
          attrs: { start: 1_000_000_000 },
          content: [{ type: 'listItem', content: [p()] }],
        }),
      ),
    ).toEqual(['orderedList.start']);
    expect(
      constructs(
        doc({
          type: 'bulletList',
          content: [{ type: 'listItem', content: [{ type: 'heading', attrs: { level: 1 } }] }],
        }),
      ),
    ).toEqual(['heading']);
    expect(
      constructs(
        doc({
          type: 'taskList',
          content: [
            { type: 'taskItem', attrs: { checked: 'yes' }, content: [p()] },
            {
              type: 'taskItem',
              attrs: { checked: true },
              content: [p(), { type: 'bulletList', content: [] }],
            },
            { type: 'listItem', content: [p()] },
            { type: 'taskItem', attrs: { checked: false } },
          ],
        }),
      ),
    ).toEqual(['taskItem.checked', 'bulletList', 'listItem', 'taskItem.empty']);
  });

  it('checks quotes, code, rules and breaks', () => {
    expect(constructs(doc({ type: 'blockquote' }))).toEqual(['blockquote.empty']);
    expect(
      constructs(
        doc({
          type: 'codeBlock',
          attrs: { language: 'Go Lang' },
          content: [text('a', [{ type: 'bold' }]), { type: 'hardBreak' }],
        }),
      ),
    ).toEqual(['codeBlock.language', 'codeBlock.marks', 'codeBlock.hardBreak']);
    expect(
      constructs(doc({ type: 'codeBlock', attrs: { language: '' }, content: [text('a\n\tb')] })),
    ).toEqual([]);
    expect(constructs(doc({ type: 'horizontalRule', content: [p()] }))).toEqual([
      'horizontalRule.content',
    ]);
    expect(constructs(doc(p({ type: 'hardBreak', attrs: { x: 1 } })))).toEqual(['hardBreak.x']);
  });

  it('checks images, mentions and task keys', () => {
    expect(
      constructs(
        doc({
          type: 'image',
          attrs: { attachmentId: 'X', width: 'half', caption: 'я'.repeat(301), src: 'u' },
        }),
      ),
    ).toEqual(['image.src', 'image.attachmentId', 'image.width', 'image.caption']);
    expect(
      constructs(
        doc({ type: 'image', attrs: { attachmentId: UUID, width: 'small', caption: null } }),
      ),
    ).toEqual([]);
    expect(
      constructs(
        doc(
          p(
            { type: 'mention', attrs: { id: UUID.toUpperCase(), label: 'Д' } },
            { type: 'taskRef', attrs: { key: 'dev-1' }, content: [text('x')] },
          ),
        ),
      ),
    ).toEqual(['mention.label', 'mention.id', 'taskRef.key', 'taskRef.content']);
  });

  it('checks marks on inline atoms and refuses them on blocks', () => {
    const evil = [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }];
    expect(
      constructs(
        doc(
          p(
            { type: 'hardBreak', marks: evil },
            { type: 'mention', attrs: { id: UUID }, marks: evil },
            { type: 'taskRef', attrs: { key: 'DEV-14' }, marks: [{ type: 'bold' }] },
          ),
        ),
      ),
    ).toEqual(['link.href', 'link.href']);
    expect(
      constructs(
        doc(
          { type: 'paragraph', marks: [{ type: 'bold' }] },
          {
            type: 'bulletList',
            content: [{ type: 'listItem', marks: evil, content: [p()] }],
          },
        ),
      ),
    ).toEqual(['paragraph.marks', 'listItem.marks']);
  });

  it('checks the table shape', () => {
    expect(constructs(doc({ type: 'table', content: [] }))).toEqual(['table.empty']);
    expect(
      constructs(
        doc({
          type: 'table',
          content: [
            row(cell('tableHeader'), cell('tableHeader')),
            row(cell('tableCell')),
            row(cell('tableHeader'), cell('tableCell', { colspan: 2, rowspan: 2, colwidth: [80] })),
            { type: 'paragraph' },
            row(cell('tableCell', {}, [p(), p()]), cell('tableCell', { align: 'left' })),
          ],
        }),
      ),
    ).toEqual([
      'table.rectangular',
      'table.tableHeader',
      'tableCell.colspan',
      'tableCell.rowspan',
      'tableCell.colwidth',
      'paragraph',
      'tableCell.content',
      'tableCell.align',
    ]);
  });

  it('refuses nesting deeper than the limit', () => {
    let node: RichTextJSON = p(text('дно'));
    for (let depth = 0; depth < RICH_TEXT_MAX_DEPTH; depth += 1) {
      node = { type: 'blockquote', content: [node] };
    }
    expect(constructs(doc(node))).toContain('depth');
  });

  // ADR-099, решение 7: чип сообщения — узел `messageRef` с id-UUID во всех профилях.
  it('checks the messageRef node in every profile', () => {
    const ref = (id: unknown): RichTextJSON => ({ type: 'messageRef', attrs: { id } });
    for (const profile of ['wiki', 'tracker', 'chat'] as const) {
      expect(checkRichTextDocument(doc(p(ref(UUID))), { profile })).toEqual([]);
    }
    expect(constructs(doc(p(ref('7'))))).toEqual(['messageRef.id']);
    expect(constructs(doc(p(ref(UUID.toUpperCase()))))).toEqual(['messageRef.id']);
    expect(constructs(doc(p({ type: 'messageRef' })))).toEqual(['messageRef.id']);
    expect(constructs(doc(p({ type: 'messageRef', attrs: { id: UUID, number: '1' } })))).toEqual([
      'messageRef.number',
    ]);
    expect(
      constructs(doc(p({ type: 'messageRef', attrs: { id: UUID }, content: [text('x')] }))),
    ).toEqual(['messageRef.content']);
  });

  it('allows marks on a messageRef like on the other inline atoms', () => {
    const bold = { type: 'messageRef', attrs: { id: UUID }, marks: [{ type: 'bold' }] };
    expect(constructs(doc(p(bold)))).toEqual([]);
    expect(
      constructs(
        doc(
          p({
            type: 'messageRef',
            attrs: { id: UUID },
            marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
          }),
        ),
      ),
    ).toEqual(['link.href']);
  });

  // ADR-099, решение 2: у `chat` нет заголовков, чек-листов, таблиц, картинок и линии.
  it('lets the chat profile keep paragraphs, lists, a quote and code, and nothing else', () => {
    const chat = (value: RichTextJSON) =>
      checkRichTextDocument(value, { profile: 'chat' }).map((issue) => issue.construct);
    const item = (content: RichTextJSON): RichTextJSON => ({
      type: 'listItem',
      content: [content],
    });
    expect(
      chat(
        doc(
          p(
            text('привет '),
            { type: 'mention', attrs: { id: UUID } },
            { type: 'taskRef', attrs: { key: 'DEV-1' } },
          ),
          { type: 'bulletList', content: [item(p(text('a')))] },
          { type: 'orderedList', attrs: { start: 3 }, content: [item(p(text('b')))] },
          { type: 'blockquote', content: [p(text('q'))] },
          { type: 'codeBlock', content: [text('x = 1')] },
        ),
      ),
    ).toEqual([]);
    expect(chat(doc({ type: 'heading', attrs: { level: 1 }, content: [text('H')] }))).toEqual([
      'heading',
    ]);
    expect(chat(doc({ type: 'horizontalRule' }))).toEqual(['horizontalRule']);
    expect(
      chat(
        doc({
          type: 'taskList',
          content: [{ type: 'taskItem', attrs: { checked: false }, content: [p(text('x'))] }],
        }),
      ),
    ).toEqual(['taskList']);
    expect(chat(doc({ type: 'image', attrs: { attachmentId: UUID, width: 'full' } }))).toEqual([
      'image',
    ]);
    expect(chat(doc({ type: 'table', content: [row(cell('tableHeader'))] }))).toEqual(['table']);
  });

  it('exposes the message id pattern and the limit of refs per text', () => {
    expect(MESSAGE_ID_PATTERN.test(UUID)).toBe(true);
    expect(MESSAGE_ID_PATTERN.test('0192F1C4-7A1E-7C3E-9D2B-5B1F0E3A9C11')).toBe(false);
    expect(MAX_MESSAGE_REFS_PER_TEXT).toBe(50);
  });
});
