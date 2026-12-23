import type { RichTextJSON } from './model/types';
import { isRichTextLinkHref } from './schema';

/**
 * Документ и простой текст трекера (ADR-078, решения 1, 3 и 4): текстовая
 * проекция документа и документ из старого текста. Близнецы — функции общего
 * Go-пакета `ambt_proto/doc` (решение 6); правила держат общие фикстуры
 * `src/editor/fixtures/tracker/` — копия `doc/testdata/tracker` из `ambt_proto`. Без TipTap: проекцию
 * считает и лёгкий показ (`./react`), и редактор (`./editor`).
 */

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const KEY = '[A-Z][A-Z0-9]{1,9}-[1-9][0-9]{0,17}';
const NUMBER = '[1-9][0-9]{0,17}';

/** Токены простого текста: человек, страница, задача, сообщение (ADR-064, р. 3; ADR-074, р. 6 и 12; ADR-099, р. 7). */
const TOKEN = new RegExp(
  `@\\[(${UUID})\\]|\\[\\[wiki:(${NUMBER})\\]\\]|\\[\\[task:(${KEY})\\]\\]|\\[\\[chat:(${UUID})\\]\\]`,
  'g',
);

/**
 * Групповые упоминания чата (ADR-104, решение 1): «@[dept:<uuid>]» и «@[channel]». В простой текст
 * (`richTextFromPlainText`) они узлами не становятся — узлы только в профиле `chat`, — но в тексте
 * человека обезвреживаются, как `@[<uuid>]`: проекция не должна выдать набранное за токен.
 */

/**
 * Текст, совпадающий с токеном, обезвреживается полноширинным знаком (решение 1,
 * как `toMarkup` трекера): у `[[wiki:` и `[[task:` двоеточие — «：» (U+FF1A), у
 * `@[` скобка — «［» (U+FF3B). `at` — сдвиг заменяемого знака от начала совпадения.
 */
const NEUTRALIZE = [
  { find: new RegExp(`\\[\\[wiki:(?=${NUMBER}\\]\\])`, 'g'), at: 6, to: '\uFF1A' },
  { find: new RegExp(`\\[\\[task:(?=${KEY}\\]\\])`, 'g'), at: 6, to: '\uFF1A' },
  // ADR-099, решение 7: набранный `[[chat:<uuid>]]` не отличить от чипа сообщения.
  { find: new RegExp(`\\[\\[chat:(?=${UUID}\\]\\])`, 'g'), at: 6, to: '\uFF1A' },
  { find: new RegExp(`@\\[(?=${UUID}\\])`, 'g'), at: 1, to: '\uFF3B' },
  // ADR-104, решение 1: набранные «@[dept:<uuid>]» и «@[channel]» — тоже не токены (фикстура
  // `tracker/projection/neutralize_group_mentions.json` Go-пакета).
  { find: new RegExp(`@\\[(?=dept:${UUID}\\])`, 'g'), at: 1, to: '\uFF3B' },
  { find: /@\[(?=channel\])/g, at: 1, to: '\uFF3B' },
] as const;

/**
 * Ссылка в старом тексте — те же правила, что у показа комментария трекера
 * (ADR-064, решение 12; `splitCommentBody`): http(s) до пробела или угловой
 * скобки, хвостовая пунктуация и непарная закрывающая скобка — не адрес.
 */
const LINK = /https?:\/\/[^\s<>]+/gi;
const TRAILING_PUNCTUATION = /[.,;:!?…»"'”’]+$/;
const OPENING: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
const SCHEME_ONLY = /^https?:\/\/$/i;

const trimLinkTail = (raw: string): string => {
  let link = raw;
  for (;;) {
    const trimmed = link.replace(TRAILING_PUNCTUATION, '');
    const last = trimmed.at(-1) ?? '';
    const opening = OPENING[last];
    if (opening && trimmed.split(last).length > trimmed.split(opening).length) {
      link = trimmed.slice(0, -1);
      continue;
    }
    return trimmed;
  }
};

/**
 * Знаки, которых нет в тексте документа (`isPrintableRichText`): управляющие,
 * кроме табуляции и перевода строки, U+FEFF и U+FFFD. `\r`, U+2028 и U+2029
 * до этого становятся переводом строки.
 */
// biome-ignore lint/suspicious/noControlCharactersInRegex: вычищаем именно управляющие символы
const CONTROL = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\uFEFF\uFFFD]/g;

/** Буква, цифра, знак-модификатор или «_» — как `isWordRune` Go-пакета. */
const WORD = /[\p{L}\p{N}\p{M}_]/u;
const KEY_AT = new RegExp(`^${KEY}`);

/**
 * Ключи задач в тексте — правило канонизации Go-пакета (`findTaskKeys`,
 * решение 4): ключ начинается не после буквы, цифры, знака-модификатора или
 * «_» и не продолжается ими же. «XDEV-12» — ключ XDEV-12, «DEV-12a» — текст.
 * Позиции — в единицах UTF-16 строки JS.
 */
export const findRichTextTaskKeys = (text: string): Array<{ start: number; end: number }> => {
  const found: Array<{ start: number; end: number }> = [];
  let prev = '';
  let i = 0;
  while (i < text.length) {
    const char = String.fromCodePoint(text.codePointAt(i) ?? 0);
    if (char >= 'A' && char <= 'Z' && (prev === '' || !WORD.test(prev))) {
      const match = KEY_AT.exec(text.slice(i));
      if (match) {
        const end = i + match[0].length;
        const next = end < text.length ? String.fromCodePoint(text.codePointAt(end) ?? 0) : '';
        if (next === '' || !WORD.test(next)) {
          found.push({ start: i, end });
          prev = '0';
          i = end;
          continue;
        }
      }
    }
    prev = char;
    i += char.length;
  }
  return found;
};

const textNode = (text: string, href?: string): RichTextJSON =>
  href
    ? { type: 'text', text, marks: [{ type: 'link', attrs: { href } }] }
    : { type: 'text', text };

/** Текст вне ссылок: ключи задач — узлы `taskRef` (канонизация, решение 4). */
const withTaskKeys = (text: string): RichTextJSON[] => {
  const nodes: RichTextJSON[] = [];
  let from = 0;
  for (const { start, end } of findRichTextTaskKeys(text)) {
    if (start > from) {
      nodes.push(textNode(text.slice(from, start)));
    }
    nodes.push({ type: 'taskRef', attrs: { key: text.slice(start, end) } });
    from = end;
  }
  if (from < text.length) {
    nodes.push(textNode(text.slice(from)));
  }
  return nodes;
};

/** Текст без токенов: адреса — текст с меткой `link`, остальное — с ключами задач. */
const withLinks = (text: string): RichTextJSON[] => {
  const nodes: RichTextJSON[] = [];
  let from = 0;
  for (const match of text.matchAll(LINK)) {
    const url = trimLinkTail(match[0]);
    if (SCHEME_ONLY.test(url) || !isRichTextLinkHref(url)) {
      continue;
    }
    nodes.push(...withTaskKeys(text.slice(from, match.index)));
    nodes.push(textNode(url, url));
    from = match.index + url.length;
  }
  nodes.push(...withTaskKeys(text.slice(from)));
  return nodes;
};

/** Строка старого текста: токены — узлы, дальше адреса и ключи. */
const lineNodes = (line: string): RichTextJSON[] => {
  const nodes: RichTextJSON[] = [];
  let from = 0;
  for (const match of line.matchAll(TOKEN)) {
    nodes.push(...withLinks(line.slice(from, match.index)));
    const [, id, number, key, messageId] = match;
    if (id) {
      nodes.push({ type: 'mention', attrs: { id } });
    } else if (messageId) {
      nodes.push({ type: 'messageRef', attrs: { id: messageId } });
    } else if (number) {
      nodes.push({ type: 'pageRef', attrs: { number } });
    } else if (key) {
      nodes.push({ type: 'taskRef', attrs: { key } });
    }
    from = match.index + match[0].length;
  }
  nodes.push(...withLinks(line.slice(from)));
  // Соседние тексты без меток — один узел (каноническая форма).
  return nodes.reduce<RichTextJSON[]>((merged, node) => {
    const last = merged.at(-1);
    if (last?.type === 'text' && node.type === 'text' && !last.marks && !node.marks) {
      last.text = `${last.text ?? ''}${node.text ?? ''}`;
    } else {
      merged.push(node);
    }
    return merged;
  }, []);
};

/**
 * Документ из старого простого текста (ADR-078, решение 3), близнец
 * `doc.FromPlainText`. Пустая строка или несколько подряд — граница абзаца
 * (пустых абзацев нет), одиночный `\n` — `hardBreak`; токены `@[uuid]`,
 * `[[wiki:N]]`, `[[task:KEY]]`, `[[chat:<uuid>]]` — узлы, обезвреженные полноширинным знаком —
 * текст; адрес http(s) — текст с меткой `link`; ключ задачи в тексте — `taskRef`
 * (канонизация, решение 4). Прочее — текст как есть: `*`, `#`, `- [ ]` и `1.`
 * разметкой не становятся. `\r\n`, `\r`, U+2028 и U+2029 — перевод строки;
 * табуляция остаётся; прочие управляющие знаки, U+FEFF и U+FFFD вычищаются. Пустой текст — один пустой абзац.
 */
export const richTextFromPlainText = (text: string): RichTextJSON => {
  const clean = text
    .replace(/\r\n?|[\u2028\u2029]/g, '\n')
    .replace(CONTROL, '')
    .trim();
  const paragraphs = clean === '' ? [] : clean.split(/\n{2,}/);
  return {
    type: 'doc',
    content:
      paragraphs.length === 0
        ? [{ type: 'paragraph' }]
        : paragraphs.map((paragraph) => {
            const content = paragraph
              .split('\n')
              .flatMap((line, index) =>
                index === 0 ? lineNodes(line) : [{ type: 'hardBreak' }, ...lineNodes(line)],
              );
            return content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' };
          }),
  };
};

/** Кусок строчной проекции: текст человека или запись узла (токен не обезвреживается). */
interface Piece {
  text: string;
  plain: boolean;
}

/**
 * Обезвреживание текста, совпадающего с токеном (решение 1): ищется по всей
 * строке, а меняется знак, только если он из текста человека. Так `[[task:`
 * текстом перед узлом задачи (голый ключ) тоже обезвреживается, а токены
 * узлов — нет.
 */
const neutralize = (pieces: readonly Piece[]): string => {
  const joined = pieces.map((piece) => piece.text).join('');
  const plainAt = new Uint8Array(joined.length);
  let offset = 0;
  for (const piece of pieces) {
    if (piece.plain) {
      plainAt.fill(1, offset, offset + piece.text.length);
    }
    offset += piece.text.length;
  }
  const chars = joined.split('');
  for (const { find, at, to } of NEUTRALIZE) {
    for (const match of joined.matchAll(find)) {
      const index = match.index + at;
      if (plainAt[index] === 1) {
        chars[index] = to;
      }
    }
  }
  return chars.join('');
};

const linkHref = (node: RichTextJSON): string | null => {
  const link = node.marks?.find((mark) => mark.type === 'link');
  return typeof link?.attrs?.href === 'string' ? link.attrs.href : null;
};

/** Запись строчного узла в проекции; текст — `plain`. */
const inlinePiece = (node: RichTextJSON): Piece => {
  switch (node.type) {
    case 'text':
      return { text: node.text ?? '', plain: true };
    case 'hardBreak':
      return { text: '\n', plain: false };
    case 'mention':
      return { text: `@[${String(node.attrs?.id ?? '')}]`, plain: false };
    case 'pageRef':
      return { text: `[[wiki:${String(node.attrs?.number ?? '')}]]`, plain: false };
    case 'messageRef':
      return { text: `[[chat:${String(node.attrs?.id ?? '')}]]`, plain: false };
    case 'departmentMention':
      return { text: `@[dept:${String(node.attrs?.id ?? '')}]`, plain: false };
    case 'channelMention':
      return { text: '@[channel]', plain: false };
    case 'taskRef':
      return { text: String(node.attrs?.key ?? ''), plain: false };
    default:
      return { text: '', plain: false };
  }
};

/**
 * Строчное содержимое: метки не печатаются; ссылка с подписью, равной адресу, —
 * один адрес, иначе `подпись (адрес)`. Подряд идущие узлы под одной ссылкой —
 * одна подпись.
 */
const inlineText = (nodes: readonly RichTextJSON[]): string => {
  const pieces: Piece[] = [];
  let index = 0;
  while (index < nodes.length) {
    const node = nodes[index] as RichTextJSON;
    const href = linkHref(node);
    if (href === null) {
      pieces.push(inlinePiece(node));
      index += 1;
      continue;
    }
    const caption: Piece[] = [];
    while (index < nodes.length && linkHref(nodes[index] as RichTextJSON) === href) {
      caption.push(inlinePiece(nodes[index] as RichTextJSON));
      index += 1;
    }
    if (caption.map((piece) => piece.text).join('') === href) {
      pieces.push({ text: href, plain: true });
    } else {
      pieces.push(...caption, { text: ` (${href})`, plain: true });
    }
  }
  return neutralize(pieces);
};

const children = (node: RichTextJSON): readonly RichTextJSON[] => node.content ?? [];

/** Строки пункта: первая — с маркером, остальные — с отступом в два пробела. */
const itemLines = (marker: string, item: RichTextJSON): string => {
  const body = joinBlocks(children(item), '\n');
  return body
    .split('\n')
    .map((line, index) => (index === 0 ? `${marker}${line}` : line === '' ? '' : `  ${line}`))
    .join('\n');
};

const blockText = (node: RichTextJSON): string => {
  switch (node.type) {
    case 'paragraph':
    case 'heading':
      return inlineText(children(node));
    case 'codeBlock':
      return neutralize(children(node).map((child) => ({ text: child.text ?? '', plain: true })));
    case 'horizontalRule':
      return '---';
    case 'blockquote':
      return blocksText(children(node))
        .split('\n')
        .map((line) => (line === '' ? '>' : `> ${line}`))
        .join('\n');
    case 'bulletList':
      return children(node)
        .map((item) => itemLines('- ', item))
        .join('\n');
    case 'orderedList': {
      const start = typeof node.attrs?.start === 'number' ? node.attrs.start : 1;
      return children(node)
        .map((item, index) => itemLines(`${start + index}. `, item))
        .join('\n');
    }
    case 'taskList':
      return children(node)
        .map((item) => itemLines(item.attrs?.checked === true ? '[x] ' : '[ ] ', item))
        .join('\n');
    case 'table':
      return children(node)
        .map((row) =>
          children(row)
            .map((cell) => children(cell).map(blockText).join(' '))
            .join(' | '),
        )
        .join('\n');
    // Картинка — пусто, подпись тоже: проекция — текст реплики, файлы
    // показываются рядом (ADR-090, решение 2), как `Projection` Go-пакета.
    default:
      return '';
  }
};

/**
 * Блоки через разделитель; блок с пустой проекцией (пустой абзац) пропускается —
 * как `projectBlocks` Go-пакета: иначе пустой абзац в пункте или цитате давал бы
 * лишнюю пустую строку, которой нет у сервера.
 */
function joinBlocks(nodes: readonly RichTextJSON[], separator: string): string {
  return nodes
    .map(blockText)
    .filter((text) => text !== '')
    .join(separator);
}

const blocksText = (nodes: readonly RichTextJSON[]): string => joinBlocks(nodes, '\n\n');

/** Нормализация решения 1: три и больше `\n` — два, края без пробелов (`finalize` Go). */
const finalize = (text: string): string => text.replace(/\n{3,}/g, '\n\n').trim();

/**
 * Текстовая проекция документа трекера (ADR-078, решение 1), близнец
 * `doc.TrackerText` Go-пакета: её хранят `tasks.description` и
 * `task_comments.body`, по ней — поиск, выгрузка, отрывок уведомления и лимит
 * 10 000 знаков (решение 5).
 *
 * - блоки — через пустую строку, `hardBreak` — `\n`;
 * - заголовок — строкой без `#`; пункт — `- `, `N. ` (с `start`), `[ ] ` / `[x] `;
 *   продолжение пункта и вложенный список — с отступом в два пробела на уровень;
 *   цитата — `> ` у каждой строки (пустая — `>`); блок кода — как есть; линия —
 *   `---`; строка таблицы — ячейки через ` | `;
 * - метки не печатаются; ссылка с подписью, равной адресу, — адрес, иначе
 *   `подпись (адрес)`;
 * - `mention` — `@[<uuid>]`, `departmentMention` — `@[dept:<uuid>]`, `channelMention` — `@[channel]`, `pageRef` — `[[wiki:<номер>]]`, `messageRef` — `[[chat:<uuid>]]`, `taskRef` — голый ключ;
 * - текст, совпадающий с токеном, обезврежен полноширинным знаком — и в коде;
 * - три и больше переводов строки подряд — два, края текста без пробелов.
 */
export const richTextProjection = (doc: RichTextJSON): string =>
  finalize(blocksText(children(doc)));

/** Пункт чек-листа: отмечен ли и его текст в проекции без маркера. */
export interface RichTextTaskItem {
  checked: boolean;
  /**
   * Проекция пункта без собственного маркера `[ ] ` / `[x] ` (ADR-078, решение 8):
   * абзацы пункта через `\n`, без отступов, с нормализацией проекции. Её сверяет
   * сервер при отметке.
   */
  text: string;
}

/**
 * Пункты чек-листов документа в порядке обхода (с нуля) — `index` отметки
 * пункта (ADR-078, решение 8): списки в цитатах и пунктах обычных списков тоже.
 */
export const richTextTaskItems = (doc: RichTextJSON): RichTextTaskItem[] => {
  const items: RichTextTaskItem[] = [];
  const walk = (node: RichTextJSON): void => {
    if (node.type === 'taskItem') {
      items.push({
        checked: node.attrs?.checked === true,
        // Та же нормализация, что у всей проекции: `ChecklistItem` сервера
        // сравнивает именно её, перенос в конце или пробелы по краям дали бы `409`.
        text: finalize(joinBlocks(children(node), '\n')),
      });
      return;
    }
    children(node).forEach(walk);
  };
  walk(doc);
  return items;
};

/** Прогресс чек-листа документа: отмечено и всего (`checklist_done` / `checklist_total`). */
export const countRichTextChecklist = (doc: RichTextJSON): { done: number; total: number } => {
  const items = richTextTaskItems(doc);
  return { done: items.filter((item) => item.checked).length, total: items.length };
};

/** Длина проекции в кодовых точках — как `runeCount` сервера (решение 5). */
export const richTextLength = (text: string): number => {
  let count = 0;
  for (const _ of text) {
    count += 1;
  }
  return count;
};

/** Предел проекции описания и комментария (решение 5). */
export const RICH_TEXT_TRACKER_MAX_LENGTH = 10_000;
