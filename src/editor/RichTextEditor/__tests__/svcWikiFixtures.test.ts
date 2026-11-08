import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Editor, type JSONContent } from '@tiptap/core';
import { afterEach, describe, expect, it } from 'vitest';
import {
  checkRichTextDocument,
  type RichTextIssue,
  type RichTextJSON,
} from '../../../core/RichText';
import { createRichTextExtensions } from '../extensions';

/**
 * Сверка узла `pageRef` с эталоном svc-wiki (ADR-074, решение 12, п. 2;
 * ADR-067, решение 6): копии `internal/doc/testdata` из ambt_svc_wiki
 * (AMBT-215) — `valid/`, `canon/`, `invalid/` с префиксом папки в имени.
 * Обратная сторона — `fixtures/pageRef.json`, svc-wiki держит его копию в
 * `testdata/kit/`.
 */
const DIR = join(process.cwd(), 'src/editor/RichTextEditor/__tests__/svc-wiki');
const files = readdirSync(DIR).filter((file) => file.endsWith('.json'));
const read = <T>(file: string): T => JSON.parse(readFileSync(join(DIR, file), 'utf8')) as T;

const editors: Editor[] = [];
const roundTrip = (doc: RichTextJSON): JSONContent => {
  const editor = new Editor({
    element: null,
    extensions: createRichTextExtensions({ mention: { current: null } }),
    content: doc as JSONContent,
    enableContentCheck: true,
  });
  editors.push(editor);
  return editor.getJSON();
};

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

/** Порядок меток у узла — как у ProseMirror: по месту метки в схеме, а не в файле. */
const sortMarks = (node: JSONContent): JSONContent => ({
  ...node,
  ...(node.marks ? { marks: [...node.marks].sort((a, b) => a.type.localeCompare(b.type)) } : {}),
  ...(node.content ? { content: node.content.map(sortMarks) } : {}),
});

describe('pageRef — svc-wiki fixtures (AMBT-215)', () => {
  const documents = files.filter((file) => !file.startsWith('invalid-'));

  it('has the valid and canonical documents', () => {
    expect(documents.sort()).toEqual([
      'canon-page_ref_in_code_and_link.in.json',
      'canon-page_ref_in_code_and_link.out.json',
      'valid-page_ref.json',
    ]);
  });

  // Вход канонизации (узел под `code` и `link`) — тоже документ схемы: его
  // принимает и кит, и svc-wiki до канонизации.
  it.each(documents)('%s passes the whitelist and survives getJSON(setContent(f))', (file) => {
    const doc = read<RichTextJSON>(file);
    expect(checkRichTextDocument(doc)).toEqual([]);
    expect(sortMarks(roundTrip(doc))).toEqual(sortMarks(doc as JSONContent));
  });

  const invalid = files.filter((file) => file.startsWith('invalid-'));

  it('has every refusal of svc-wiki', () => {
    expect(invalid).toHaveLength(9);
  });

  // Отказ — в обоих; путь и конструкция атрибутов узла — те же, что у Go.
  // Прочие конструкции (блок, содержимое, `code` с меткой) кит называет
  // по-своему, как и у `taskRef`.
  it.each(invalid)('%s is refused', (file) => {
    const { doc, expect: refusal } = read<{ doc: RichTextJSON; expect: RichTextIssue }>(file);
    const issues = checkRichTextDocument(doc);
    expect(issues).not.toEqual([]);
    if (refusal.construct.startsWith('pageRef.')) {
      expect(issues).toContainEqual(refusal);
    }
  });
});
