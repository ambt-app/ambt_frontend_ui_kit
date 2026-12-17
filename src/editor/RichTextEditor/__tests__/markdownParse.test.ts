import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findRichTextTaskKeys, type RichTextJSON } from '../../../core/RichText';
import { hasPipeInCodeSpan, parseRichTextMarkdown } from '../markdown/parse';

/**
 * Разбор вставки Markdown (ADR-067, решение 6, «Обновлено 2026-12-02»; AMBT-324).
 * Диалект — сервера: пары `valid/*.md` → `*.json` из `ambt_proto/doc` (копия в
 * `svc-doc-md/`). Вне диалекта сервер отказывает, кит упрощает — таблица ниже.
 */
const DIR = join(process.cwd(), 'src/editor/RichTextEditor/__tests__/svc-doc-md');
const pairs = readdirSync(DIR)
  .filter((file) => file.endsWith('.md') && file !== 'README.md')
  .map((file) => file.replace(/\.md$/, ''));

const parse = (source: string): RichTextJSON => {
  const doc = parseRichTextMarkdown(source, {
    knowsPerson: () => true,
    knowsAttachment: () => true,
  });
  if (!doc) {
    throw new Error('parse returned null');
  }
  return doc;
};

/** Голый ключ задачи — узел: так его сделает правило вставки редактора (и канонизация сервера). */
const withTaskKeys = (node: RichTextJSON): RichTextJSON => {
  if (!node.content) {
    return node;
  }
  const content: RichTextJSON[] = [];
  for (const child of node.content) {
    const marks = child.marks ?? [];
    if (child.type !== 'text' || marks.some((m) => m.type === 'code' || m.type === 'link')) {
      content.push(withTaskKeys(child));
      continue;
    }
    const value = child.text ?? '';
    let from = 0;
    const piece = (text: string): RichTextJSON =>
      marks.length > 0 ? { type: 'text', text, marks } : { type: 'text', text };
    for (const { start, end } of findRichTextTaskKeys(value)) {
      if (start > from) {
        content.push(piece(value.slice(from, start)));
      }
      const ref: RichTextJSON = { type: 'taskRef', attrs: { key: value.slice(start, end) } };
      content.push(marks.length > 0 ? { ...ref, marks } : ref);
      from = end;
    }
    if (from < value.length) {
      content.push(piece(value.slice(from)));
    }
  }
  return { ...node, content };
};

const read = (name: string, ext: string): string =>
  readFileSync(join(DIR, `${name}.${ext}`), 'utf8');

describe('parseRichTextMarkdown — диалект сервера', () => {
  it.each(pairs)('%s', (name) => {
    const want = JSON.parse(read(name, 'json')) as RichTextJSON;
    expect(withTaskKeys(parse(read(name, 'md')))).toEqual(want);
  });
});

const text = (value: string, marks?: RichTextJSON['marks']): RichTextJSON =>
  marks ? { type: 'text', text: value, marks } : { type: 'text', text: value };
const p = (...content: RichTextJSON[]): RichTextJSON =>
  content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' };
const doc = (...content: RichTextJSON[]): RichTextJSON => ({ type: 'doc', content });
const link = (href: string) => [{ type: 'link', attrs: { href } }];

describe('parseRichTextMarkdown — вне диалекта упрощается', () => {
  it('turns h4–h6 into h3', () => {
    expect(parse('#### Четыре\n\n###### Шесть')).toEqual(
      doc(
        { type: 'heading', attrs: { level: 3 }, content: [text('Четыре')] },
        { type: 'heading', attrs: { level: 3 }, content: [text('Шесть')] },
      ),
    );
  });

  it('keeps raw HTML as text and a <br> as a break', () => {
    expect(parse('a <b>жирный</b> b<br>c')).toEqual(
      doc(p(text('a <b>жирный</b> b'), { type: 'hardBreak' }, text('c'))),
    );
    expect(parse('<div>\nблок\n</div>')).toEqual(
      doc(
        p(
          text('<div>'),
          { type: 'hardBreak' },
          text('блок'),
          { type: 'hardBreak' },
          text('</div>'),
        ),
      ),
    );
  });

  it('turns an external image into a link and other images into their caption', () => {
    expect(parse('![Схема](https://img.example/a.png)')).toEqual(
      doc(p(text('Схема', link('https://img.example/a.png')))),
    );
    expect(parse('![](https://img.example/a.png)')).toEqual(
      doc(p(text('https://img.example/a.png', link('https://img.example/a.png')))),
    );
    expect(parse('до ![подпись](attachment:9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d) после')).toEqual(
      doc(p(text('до подпись после'))),
    );
  });

  // Вложение — узлом только если потребитель его знает (ревью ambt#283): чужой
  // id сервер отвергает. Иначе подпись, без подписи — сам адрес.
  it('keeps an attachment image only for a known attachment of this page', () => {
    const id = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
    const known = (value: string) => value === id;
    expect(
      parseRichTextMarkdown(`![Схема](attachment:${id} "small")`, { knowsAttachment: known }),
    ).toEqual(
      doc({ type: 'image', attrs: { attachmentId: id, width: 'small', caption: 'Схема' } }),
    );
    const other = '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f';
    expect(
      parseRichTextMarkdown(`![Схема](attachment:${other})`, { knowsAttachment: known }),
    ).toEqual(doc(p(text('Схема'))));
    expect(parseRichTextMarkdown(`![](attachment:${other})`, { knowsAttachment: known })).toEqual(
      doc(p(text(`attachment:${other}`))),
    );
    // Профиль tracker: функции нет — картинки нет.
    expect(parseRichTextMarkdown(`![Схема](attachment:${id})`)).toEqual(doc(p(text('Схема'))));
  });

  it('drops a link that is not http(s) or too long, and a link title', () => {
    expect(parse('[почта](mailto:a@b.c) и <mailto:a@b.c>')).toEqual(
      doc(p(text('почта и mailto:a@b.c'))),
    );
    const long = `https://a.example/${'x'.repeat(2048)}`;
    expect(parse(`[длинная](${long})`)).toEqual(doc(p(text('длинная'))));
    expect(parse('[с title](https://a.example "заголовок")')).toEqual(
      doc(p(text('с title', link('https://a.example')))),
    );
  });

  it('keeps a mixed or ordered checklist as a plain list with the box as text', () => {
    expect(parse('- [ ] задача\n- просто пункт')).toEqual(
      doc({
        type: 'bulletList',
        content: [
          { type: 'listItem', content: [p(text('[ ] задача'))] },
          { type: 'listItem', content: [p(text('просто пункт'))] },
        ],
      }),
    );
    expect(parse('1. [x] готово')).toEqual(
      doc({
        type: 'orderedList',
        attrs: { start: 1 },
        content: [{ type: 'listItem', content: [p(text('[x] готово'))] }],
      }),
    );
  });

  it('flattens blocks inside a checklist item into its paragraphs', () => {
    expect(parse('- [ ] план\n  - шаг 1\n  - шаг 2')).toEqual(
      doc({
        type: 'taskList',
        content: [
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [p(text('план')), p(text('шаг 1')), p(text('шаг 2'))],
          },
        ],
      }),
    );
  });

  it('keeps only the code mark on code inside other formatting', () => {
    expect(parse('**жирный `код`**')).toEqual(
      doc(p(text('жирный ', [{ type: 'bold' }]), text('код', [{ type: 'code' }]))),
    );
  });

  it('drops an invalid code language and lower-cases a valid one', () => {
    expect(parse('```Python\nx\n```\n\n```two words\ny\n```')).toEqual(
      doc(
        { type: 'codeBlock', attrs: { language: 'python' }, content: [text('x')] },
        { type: 'codeBlock', attrs: { language: null }, content: [text('y')] },
      ),
    );
  });

  it('drops table alignment and extra cells', () => {
    const cell = (type: string, value: string): RichTextJSON => ({
      type,
      attrs: { colspan: 1, rowspan: 1, colwidth: null },
      content: [p(text(value))],
    });
    expect(parse('| a | b |\n|:--|--:|\n| 1 | 2 | 3 |')).toEqual(
      doc({
        type: 'table',
        content: [
          { type: 'tableRow', content: [cell('tableHeader', 'a'), cell('tableHeader', 'b')] },
          { type: 'tableRow', content: [cell('tableCell', '1'), cell('tableCell', '2')] },
        ],
      }),
    );
  });

  // `|` в таблице — как у GFM и сервера; голый `|` в коде ячейки сервер
  // отвергает (`table cell code`), и вставка идёт простым текстом (ревью kit#144,
  // решение координатора 02.12) — та же проверка, что `pipeInCodeSpan`.
  it('gives up on a bare pipe inside code in a table cell, keeps an escaped one', () => {
    const md = { knowsPerson: () => true };
    expect(
      parseRichTextMarkdown('| a | b | c |\n| --- | --- | --- |\n| 1 | `x|y` | 2 |', md),
    ).toBeNull();
    expect(
      parseRichTextMarkdown('> | a | b | c |\n> | --- | --- | --- |\n> | 1 | `x|y` | 2 |', md),
    ).toBeNull();
    // Шапка, которую `|` в коде делит на лишние колонки, — не таблица (как у
    // goldmark): абзац с кодом, а не отказ.
    expect(parse('| `a|b` | c |\n| --- | --- |\n| 1 | 2 |').content?.[0]?.type).toBe('paragraph');

    const cells = (doc: RichTextJSON, row: number) =>
      (doc.content?.[0]?.content?.[row]?.content ?? []).map(
        (cell) => cell.content?.[0]?.content ?? [],
      );
    const code = (value: string) => text(value, [{ type: 'code' }]);
    expect(cells(parse('| a | b |\n| --- | --- |\n| `x\\|y` | z |'), 1)).toEqual([
      [code('x|y')],
      [text('z')],
    ]);
    // Кавычки в разных ячейках сервер считает одним спаном с `|` внутри
    // (`pipeInCodeSpan`) и строку отвергает — у нас тоже простой текст.
    expect(
      parseRichTextMarkdown('| char | example |\n| --- | --- |\n| ` | `code` |', md),
    ).toBeNull();
    expect(
      parseRichTextMarkdown('| a | b |\n| --- | --- |\n| use `foo | use `bar |', md),
    ).toBeNull();
    // Незакрытая кавычка без пары — не спан, таблица прежняя.
    expect(cells(parse('| char | b |\n| --- | --- |\n| ` | x |'), 1)).toEqual([
      [text('`')],
      [text('x')],
    ]);
    // `|` в коде вне таблицы и в ограде — не строка таблицы.
    expect(parse('вне таблицы `a|b`').content?.[0]?.content).toEqual([
      text('вне таблицы '),
      code('a|b'),
    ]);
    expect(parse('```\n| a | b |\n| --- | --- |\n| `x|y` | z |\n```').content?.[0]?.type).toBe(
      'codeBlock',
    );
  });

  it('ports pipeInCodeSpan from the server', () => {
    expect(hasPipeInCodeSpan('| `x|y` |')).toBe(true);
    expect(hasPipeInCodeSpan('| `x\\|y` |')).toBe(false);
    expect(hasPipeInCodeSpan('| \\`x|y` |')).toBe(false);
    expect(hasPipeInCodeSpan('| ``a`|`b`` |')).toBe(true);
    expect(hasPipeInCodeSpan('| ` | `code` |')).toBe(true);
    expect(hasPipeInCodeSpan('| use `foo | use `bar |')).toBe(true);
  });

  // Ревью kit#144: в пункте чек-листа только абзацы — картинка и черта
  // становятся абзацами, а не пропадают.
  it('keeps an image and a rule inside a checklist item as paragraphs', () => {
    const id = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
    const known = { knowsAttachment: () => true };
    expect(
      parseRichTextMarkdown(`- [ ] шаг\n\n  ![схема](attachment:${id})\n\n  ---`, known),
    ).toEqual(
      doc({
        type: 'taskList',
        content: [
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [p(text('шаг')), p(text('схема')), p(text('---'))],
          },
        ],
      }),
    );
    expect(parseRichTextMarkdown(`- [x] шаг\n\n  ![](attachment:${id})`, known)).toEqual(
      doc({
        type: 'taskList',
        content: [
          {
            type: 'taskItem',
            attrs: { checked: true },
            content: [p(text('шаг')), p(text(`attachment:${id}`))],
          },
        ],
      }),
    );
  });

  it('keeps a mention of an unknown person as text', () => {
    const id = '0b8f1c2e-5d4a-4c1e-9f3a-2b7c6d8e9f01';
    expect(parseRichTextMarkdown(`привет @[${id}]`, { knowsPerson: () => false })).toEqual(
      doc(p(text(`привет @[${id}]`))),
    );
    expect(parseRichTextMarkdown(`привет @[${id}]`, { knowsPerson: (v) => v === id })).toEqual(
      doc(p(text('привет '), { type: 'mention', attrs: { id } })),
    );
  });

  it('keeps escaped and invalid refs as text and a ref inside a link as its token', () => {
    expect(parse('\\[[task:DEV-1]] и [[task:dev-1]] и [[wiki:0]]')).toEqual(
      doc(p(text('[[task:DEV-1]] и [[task:dev-1]] и [[wiki:0]]'))),
    );
    expect(parse('[см. [[task:DEV-1]]](https://a.example)')).toEqual(
      doc(p(text('см. [[task:DEV-1]]', link('https://a.example')))),
    );
  });

  it('leaves a bare url as text (linkify off, like the server)', () => {
    expect(parse('см. https://a.example')).toEqual(doc(p(text('см. https://a.example'))));
  });
});

// ADR-099, решение 7: `[[chat:<uuid>]]` — узел `messageRef`; неверный id и подпись ссылки — текст.
describe('parseRichTextMarkdown — message token', () => {
  const ID = '0192f1c4-7a1e-7c3e-9d2b-5b1f0e3a9c11';

  it('turns [[chat:uuid]] into a messageRef and keeps a wrong id as text', () => {
    expect(parse(`см. [[chat:${ID}]]`)).toEqual(
      doc(p(text('см. '), { type: 'messageRef', attrs: { id: ID } })),
    );
    expect(parse('[[chat:42]]')).toEqual(doc(p(text('[[chat:42]]'))));
    expect(parse(`[[chat:${ID.toUpperCase()}]]`)).toEqual(
      doc(p(text(`[[chat:${ID.toUpperCase()}]]`))),
    );
  });

  it('keeps an escaped token and a token inside a link caption as text', () => {
    expect(parse(`\\[[chat:${ID}]]`)).toEqual(doc(p(text(`[[chat:${ID}]]`))));
    const caption = parse(`[[[chat:${ID}]]](https://ambt.dev)`);
    expect(JSON.stringify(caption)).not.toContain('messageRef');
  });
});
