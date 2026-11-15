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

/** Общие фикстуры с Go-пакетом `ambt_proto/doc` (ADR-078, решение 6). */
const DIR = join(process.cwd(), 'src/editor/fixtures/tracker');
const files = readdirSync(DIR).filter((file) => file.endsWith('.json'));
const read = <T>(file: string): T => JSON.parse(readFileSync(join(DIR, file), 'utf8')) as T;

interface Fixture {
  text?: string;
  doc: RichTextJSON;
  projection: string;
  taskItems?: RichTextTaskItem[];
  checklist?: { done: number; total: number };
}

const documents = files.filter((file) => !file.startsWith('invalid-'));
const plain = documents.filter((file) => file.startsWith('plain_'));

describe('tracker fixtures (ADR-078)', () => {
  it('has plain-text and structured cases', () => {
    expect(plain.length).toBeGreaterThanOrEqual(8);
    expect(documents.length - plain.length).toBeGreaterThanOrEqual(5);
  });

  it.each(documents)('%s: the document is in the tracker profile', (file) => {
    expect(checkRichTextDocument(read<Fixture>(file).doc, { profile: 'tracker' })).toEqual([]);
  });

  it.each(documents)('%s: projection', (file) => {
    const { doc, projection } = read<Fixture>(file);
    expect(richTextProjection(doc)).toBe(projection);
  });

  // Пункты чек-листа: порядок обхода — `index` отметки, текст — то, что сверяет
  // сервер (решение 8); прогресс — `checklist_done` / `checklist_total`.
  it.each(documents.filter((file) => read<Fixture>(file).taskItems))('%s: checklist', (file) => {
    const { doc, taskItems, checklist } = read<Fixture>(file);
    expect(richTextTaskItems(doc)).toEqual(taskItems);
    expect(countRichTextChecklist(doc)).toEqual(checklist);
  });

  it.each(plain)('%s: FromPlainText', (file) => {
    const { text, doc } = read<Fixture>(file);
    expect(richTextFromPlainText(text ?? '')).toEqual(doc);
  });

  it.each(files.filter((file) => file.startsWith('invalid-')))(
    '%s is refused in the tracker profile only',
    (file) => {
      const { doc, expect: refusal } = read<{ doc: RichTextJSON; expect: RichTextIssue }>(file);
      expect(checkRichTextDocument(doc, { profile: 'tracker' })).toContainEqual(refusal);
      expect(checkRichTextDocument(doc)).toEqual([]);
    },
  );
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

describe('richTextLength', () => {
  it('counts code points, as the server does', () => {
    expect(richTextLength('я😀')).toBe(2);
    expect('я😀'.length).toBe(3);
  });
});
