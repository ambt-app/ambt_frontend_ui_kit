import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkRichTextDocument,
  countRichTextChecklist,
  findRichTextTaskKeys,
  type RichTextIssue,
  type RichTextJSON,
  type RichTextTaskItem,
  richTextFromPlainText,
  richTextLength,
  richTextProjection,
  richTextTaskItems,
} from '..';

/**
 * Общие фикстуры с Go-пакетом: копия `doc/testdata/tracker` из `ambt_proto`
 * целиком (ADR-078, решение 6). Правила — README там же.
 */
const DIR = join(process.cwd(), 'src/editor/fixtures/tracker');
const list = (folder: string): string[] =>
  readdirSync(join(DIR, folder))
    .filter((file) => file.endsWith('.json'))
    .map((file) => `${folder}/${file}`);
const read = <T>(file: string): T => JSON.parse(readFileSync(join(DIR, file), 'utf8')) as T;

interface Fixture {
  text?: string;
  doc: RichTextJSON;
  projection: string;
  checklist?: { total: number; done: number; items: string[] };
}

const plain = list('plain');
const projections = list('projection');
const invalid = list('invalid');

describe('tracker fixtures (ADR-078)', () => {
  it('has plain-text, projection and refusal cases', () => {
    expect(plain.length).toBeGreaterThanOrEqual(20);
    expect(projections.length).toBeGreaterThanOrEqual(10);
    expect(invalid.length).toBeGreaterThanOrEqual(3);
  });

  it.each([...plain, ...projections])('%s: the document is in the tracker profile', (file) => {
    expect(checkRichTextDocument(read<Fixture>(file).doc, { profile: 'tracker' })).toEqual([]);
  });

  it.each([...plain, ...projections])('%s: projection', (file) => {
    const { doc, projection } = read<Fixture>(file);
    expect(richTextProjection(doc)).toBe(projection);
  });

  // Пункты чек-листа: порядок обхода — `index` отметки, текст — то, что сверяет
  // сервер (решение 8); прогресс — `checklist_done` / `checklist_total`.
  it.each(projections.filter((file) => read<Fixture>(file).checklist))('%s: checklist', (file) => {
    const { doc, checklist } = read<Fixture>(file);
    expect({
      ...countRichTextChecklist(doc),
      items: richTextTaskItems(doc).map((item: RichTextTaskItem) => item.text),
    }).toEqual(checklist);
  });

  it.each(plain)('%s: FromPlainText', (file) => {
    const { text, doc } = read<Fixture>(file);
    expect(richTextFromPlainText(text ?? '')).toEqual(doc);
  });

  // Отказ записи в профиле трекера. Путь — тот же, что у Go; имя конструкции
  // у текста кит пишет по-своему (`text.printable` против `text`).
  it.each(invalid)('%s is refused in the tracker profile', (file) => {
    const { doc, expect: refusal } = read<{ doc: RichTextJSON; expect: RichTextIssue }>(file);
    const issues = checkRichTextDocument(doc, { profile: 'tracker' });
    expect(issues.map((issue) => issue.path)).toContain(refusal.path);
    if (refusal.construct === 'image') {
      expect(checkRichTextDocument(doc)).toEqual([]);
    }
  });
});

describe('richTextFromPlainText', () => {
  // Круг «старый текст → документ → проекция» — тождество на нормализованном
  // тексте (решение 1), кроме `[[task:KEY]]`: он печатается голым ключом.
  it.each([
    'одна строка',
    'строка\nперенос\n\nабзац',
    '  края  \n\n\n\nсхлопнуты  ',
    '**не жирный** и # не заголовок',
  ])('round-trips %j', (text) => {
    const norm = (value: string) => value.replace(/\n{3,}/g, '\n\n').trim();
    expect(richTextProjection(richTextFromPlainText(text))).toBe(norm(text));
  });

  it('keeps an empty text as one empty paragraph', () => {
    expect(richTextFromPlainText('  \n\n ')).toEqual({
      type: 'doc',
      content: [{ type: 'paragraph' }],
    });
  });

  it('leaves a link longer than 2048 as text', () => {
    const url = `https://x.example/${'a'.repeat(2048)}`;
    expect(richTextFromPlainText(url).content?.[0]?.content).toEqual([{ type: 'text', text: url }]);
  });
});

describe('findRichTextTaskKeys', () => {
  const keys = (text: string) =>
    findRichTextTaskKeys(text).map(({ start, end }) => text.slice(start, end));

  it('finds keys on word boundaries, as the Go canonicalization does', () => {
    expect(keys('DEV-1, (OPS-22) XDEV-3 DEV-4a a_DEV-5 a-DEV-6 ДЕВ-7 DEV-012')).toEqual([
      'DEV-1',
      'OPS-22',
      'XDEV-3',
      'DEV-6',
    ]);
  });

  it('does not shorten a key followed by a digit', () => {
    expect(keys('DEV-1234567890123456789')).toEqual([]);
  });

  it('counts positions in UTF-16 after astral characters', () => {
    const text = '😀 DEV-9';
    expect(findRichTextTaskKeys(text)).toEqual([{ start: 3, end: 8 }]);
  });
});

describe('richTextProjection', () => {
  it('neutralizes token-like text but not node tokens', () => {
    const doc = richTextFromPlainText('[[wiki:1]] как узел');
    expect(richTextProjection(doc)).toBe('[[wiki:1]] как узел');
    expect(
      richTextProjection({
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: '[[wiki:1]] текстом' }] }],
      }),
    ).toBe('[[wiki：1]] текстом');
  });
});

// ADR-099, решение 7 (ambt_proto#64): токен чипа сообщения ведёт себя как `[[wiki:N]]`.
describe('chat message token', () => {
  const ID = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';
  const paragraphOf = (...content: RichTextJSON[]): RichTextJSON => ({
    type: 'doc',
    content: [{ type: 'paragraph', content }],
  });

  it('prints the node as [[chat:id]] and neutralizes the same text typed by a person', () => {
    expect(richTextProjection(paragraphOf({ type: 'messageRef', attrs: { id: ID } }))).toBe(
      `[[chat:${ID}]]`,
    );
    expect(richTextProjection(paragraphOf({ type: 'text', text: `[[chat:${ID}]] текстом` }))).toBe(
      `[[chat\uFF1A${ID}]] текстом`,
    );
  });

  it('neutralizes the token typed in code and leaves a malformed one alone', () => {
    expect(
      richTextProjection({
        type: 'doc',
        content: [{ type: 'codeBlock', content: [{ type: 'text', text: `[[chat:${ID}]]` }] }],
      }),
    ).toBe(`[[chat\uFF1A${ID}]]`);
    expect(richTextProjection(paragraphOf({ type: 'text', text: '[[chat:7]]' }))).toBe(
      '[[chat:7]]',
    );
    expect(
      richTextProjection(paragraphOf({ type: 'text', text: `[[chat:${ID.toUpperCase()}]]` })),
    ).toBe(`[[chat:${ID.toUpperCase()}]]`);
  });

  it('turns the token of a plain text into a node and keeps the round trip', () => {
    const doc = richTextFromPlainText(`см. [[chat:${ID}]] и ещё`);
    expect(doc.content?.[0]?.content).toEqual([
      { type: 'text', text: 'см. ' },
      { type: 'messageRef', attrs: { id: ID } },
      { type: 'text', text: ' и ещё' },
    ]);
    expect(richTextProjection(doc)).toBe(`см. [[chat:${ID}]] и ещё`);
  });

  it('does not turn a neutralized token back into a node', () => {
    const typed = richTextProjection(paragraphOf({ type: 'text', text: `[[chat:${ID}]]` }));
    const doc = richTextFromPlainText(typed);
    expect(doc.content?.[0]?.content).toEqual([{ type: 'text', text: `[[chat\uFF1A${ID}]]` }]);
  });
});

describe('richTextLength', () => {
  it('counts code points, as the server does', () => {
    expect(richTextLength('я😀')).toBe(2);
    expect('я😀'.length).toBe(3);
  });
});

// Ожидания посчитаны `doc.ChecklistItem` и `doc.Projection` Go-пакета на тех же
// документах (ADR-078, решения 1 и 8): текст пункта нормализуется, как вся
// проекция, а пустой абзац внутри пункта пропускается — иначе отметка такого
// пункта получила бы `409` от сервера (ревью #134).
describe('checklist item text and projection — edges, as in Go', () => {
  const t = (text: string): RichTextJSON => ({ type: 'text', text });
  const br: RichTextJSON = { type: 'hardBreak' };
  const p = (...content: RichTextJSON[]): RichTextJSON =>
    content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' };
  const task = (...content: RichTextJSON[]): RichTextJSON => ({
    type: 'doc',
    content: [
      {
        type: 'taskList',
        content: [{ type: 'taskItem', attrs: { checked: false }, content }],
      },
    ],
  });

  it.each([
    [
      'a trailing line break',
      task(p(t('купить молоко'), br)),
      'купить молоко',
      '[ ] купить молоко',
    ],
    ['spaces around', task(p(t('  купить молоко  '))), 'купить молоко', '[ ]   купить молоко'],
    [
      'three breaks and an empty paragraph',
      task(p(t('a'), br, br, br, t('b')), p(), p(t('c'))),
      'a\n\nb\nc',
      '[ ] a\n\n  b\n  c',
    ],
  ])('%s', (_name, doc, text, projection) => {
    expect(richTextTaskItems(doc).map((item) => item.text)).toEqual([text]);
    expect(richTextProjection(doc)).toBe(projection);
  });

  it('skips an empty paragraph inside a list item', () => {
    const doc: RichTextJSON = {
      type: 'doc',
      content: [
        {
          type: 'bulletList',
          content: [{ type: 'listItem', content: [p(t('a')), p(), p(t('b'))] }],
        },
      ],
    };
    expect(richTextProjection(doc)).toBe('- a\n  b');
  });
});
