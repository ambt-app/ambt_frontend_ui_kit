import MarkdownIt, {
  type MarkdownIt as MarkdownItParser,
  type StateInline,
  type Token,
} from 'markdown-it';
import { isRichTextLinkHref, type RichTextJSON } from '../../../core/RichText';
import {
  MESSAGE_ID_PATTERN,
  TASK_KEY_PATTERN,
  WIKI_PAGE_NUMBER_PATTERN,
} from '../../../core/RichText/schema';

/**
 * Markdown из буфера → документ схемы (ADR-067, решение 6, «Обновлено
 * 2026-12-02»; AMBT-324).
 *
 * Диалект — тот же, что у сервера (`ambt_proto/doc`, `md_parse.go`): CommonMark
 * (markdown-it, как goldmark, держит спецификацию), из GFM — таблицы и
 * зачёркнутый, чек-лист — маркированный список, все пункты которого начинаются
 * с `[ ]` / `[x]`; linkify выключен. Свои записи: `@[<uuid>]`, `[[task:KEY]]`,
 * `[[wiki:N]]`, `[[chat:<uuid>]]`, в чате ещё `@[dept:<uuid>]` и `@[channel]`; экранированные `\[[task:`, `\[[wiki:` и `\[[chat:` — текст. Голый ключ
 * задачи остаётся текстом: чипом его делает правило вставки редактора, как у
 * простого текста.
 *
 * Сервер на конструкции вне диалекта отказывает (агент MCP должен узнать о
 * потере), а здесь они упрощаются: человек видит результат сразу, и первый ⌘Z
 * возвращает сырой текст. Таблица упрощений — в ADR и в тестах.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const REF = /^\[\[(task|wiki|chat):([^\]\s]{1,40})\]\]/;
const MENTION = /^@\[([0-9a-f-]{36})\]/;
const DEPARTMENT = /^@\[dept:([0-9a-f-]{36})\]/;
const CHANNEL = '@[channel]';
const CODE_LANGUAGE = /^[a-z0-9+#-]{1,20}$/;
const TASK_PREFIX = /^\[([ xX])\](?:[ \t]+|$)/;
const BREAK_TAG = /^<br\s*\/?>$/i;
const ATTACHMENT = 'attachment:';
const CAPTION_MAX = 300;

export interface RichTextMarkdownOptions {
  /**
   * Знает ли потребитель человека с этим id (`resolvePerson`). Незнакомое
   * упоминание остаётся текстом `@[uuid]`: сервер проверяет новые упоминания по
   * участникам вики или пространства, и одно чужое сорвало бы сохранение всего
   * документа.
   */
  knowsPerson?: (id: string) => boolean;
  /**
   * Знает ли потребитель отдел (`resolveDepartment`), профиль `chat`. Незнакомый `@[dept:<uuid>]`
   * остаётся текстом, как незнакомый человек: сервер проверит новые упоминания по доступу, а чужой отдел
   * сорвал бы отправку.
   */
  knowsDepartment?: (id: string) => boolean;
  /** `@[channel]` становится узлом `channelMention` — профиль `chat`; иначе остаётся текстом. */
  channelMention?: boolean;
  /**
   * Знает ли потребитель вложение этой страницы (`resolveImage`). Только тогда
   * `![подпись](attachment:<uuid>)`, стоящая одна в абзаце, становится узлом
   * `image`: чужой id сервер отвергает, и сохранение сорвалось бы целиком. Без
   * функции (профиль `tracker`) картинки нет вовсе.
   */
  knowsAttachment?: (id: string) => boolean;
}

type Mark = NonNullable<RichTextJSON['marks']>[number];

/**
 * Строчные записи кита: `[[task:KEY]]`, `[[wiki:N]]`, `[[chat:<uuid>]]`, `@[uuid]`. Правило стоит до
 * ссылок — иначе `[[` разобрала бы ссылка-сноска. Неверный ключ или номер — не
 * наша запись, дальше идут обычные правила.
 */
const refRule = (state: StateInline, silent: boolean): boolean => {
  // Тихий проход зовёт только `skipToken` при разборе подписи ссылки. Многознаковый
  // токен с «[» там прочитался бы вложенной ссылкой и сорвал бы внешнюю — а
  // запись внутри подписи и так становится текстом (`convertInline`).
  if (silent) {
    return false;
  }
  const rest = state.src.slice(state.pos, state.posMax);
  const ref = REF.exec(rest);
  if (ref) {
    const [whole, kind, value = ''] = ref;
    const valid =
      kind === 'task'
        ? TASK_KEY_PATTERN.test(value)
        : kind === 'chat'
          ? MESSAGE_ID_PATTERN.test(value)
          : WIKI_PAGE_NUMBER_PATTERN.test(value);
    if (!valid) {
      return false;
    }
    const token = state.push(
      kind === 'task' ? 'ambt_task' : kind === 'chat' ? 'ambt_message' : 'ambt_page',
      '',
      0,
    );
    token.content = value;
    token.markup = whole;
    state.pos += whole.length;
    return true;
  }
  if (rest.startsWith(CHANNEL)) {
    const token = state.push('ambt_channel', '', 0);
    token.markup = CHANNEL;
    state.pos += CHANNEL.length;
    return true;
  }
  const department = DEPARTMENT.exec(rest);
  if (department && UUID.test(department[1] ?? '')) {
    const token = state.push('ambt_department', '', 0);
    token.content = department[1] ?? '';
    token.markup = department[0];
    state.pos += department[0].length;
    return true;
  }
  const mention = MENTION.exec(rest);
  if (mention && UUID.test(mention[1] ?? '')) {
    const token = state.push('ambt_mention', '', 0);
    token.content = mention[1] ?? '';
    token.markup = mention[0];
    state.pos += mention[0].length;
    return true;
  }
  return false;
};

const createParser = (): MarkdownItParser => {
  // `html: true` — чтобы сырой HTML пришёл токеном, а не экранированным текстом:
  // `<br>` — перенос, остальное — текст как есть.
  const md = new MarkdownIt('commonmark', { html: true, linkify: false, typographer: false });
  md.enable(['table', 'strikethrough']);
  md.inline.ruler.before('link', 'ambt_ref', refRule);
  // Ссылку с любой схемой разбираем ссылкой, чтобы снять с неё метку, а не
  // оставить сырую запись `[текст](mailto:…)` целиком. Адрес — как в источнике,
  // без процентного кодирования: так его держит и goldmark.
  md.validateLink = () => true;
  md.normalizeLink = (url) => url;
  md.normalizeLinkText = (text) => text;
  return md;
};

let parser: MarkdownItParser | null = null;

const text = (value: string, marks: Mark[]): RichTextJSON =>
  marks.length > 0 ? { type: 'text', text: value, marks } : { type: 'text', text: value };

const withMark = (marks: Mark[], mark: Mark): Mark[] =>
  marks.some((m) => m.type === mark.type) ? marks : [...marks, mark];

const hasMark = (marks: Mark[], type: string): boolean => marks.some((m) => m.type === type);

/** Подряд идущий текст с одними метками — один узел, как у `getJSON`. */
const mergeText = (nodes: RichTextJSON[]): RichTextJSON[] => {
  const out: RichTextJSON[] = [];
  for (const node of nodes) {
    const last = out.at(-1);
    if (
      last?.type === 'text' &&
      node.type === 'text' &&
      JSON.stringify(last.marks ?? []) === JSON.stringify(node.marks ?? [])
    ) {
      out[out.length - 1] = { ...last, text: `${last.text ?? ''}${node.text ?? ''}` };
    } else {
      out.push(node);
    }
  }
  return out;
};

/** Текст подписи картинки: содержимое без разметки, как alt в CommonMark. */
const altText = (tokens: readonly Token[]): string =>
  tokens
    .map((token) => {
      if (token.children) {
        return altText(token.children);
      }
      if (token.type === 'softbreak' || token.type === 'hardbreak') {
        return ' ';
      }
      return token.type.startsWith('ambt_') ? token.markup : token.content;
    })
    .join('');

const convertInline = (
  tokens: readonly Token[],
  options: RichTextMarkdownOptions,
): RichTextJSON[] => {
  const out: RichTextJSON[] = [];
  let marks: Mark[] = [];
  const stack: Mark[][] = [];
  const open = (mark: Mark | null): void => {
    stack.push(marks);
    if (mark) {
      marks = withMark(marks, mark);
    }
  };
  const close = (): void => {
    marks = stack.pop() ?? [];
  };
  const inLink = (): boolean => hasMark(marks, 'link');

  for (const token of tokens) {
    switch (token.type) {
      case 'text':
      case 'text_special':
        if (token.content) {
          out.push(text(token.content, marks));
        }
        break;
      case 'softbreak':
        out.push(text(' ', marks));
        break;
      case 'hardbreak':
        out.push(marks.length > 0 ? { type: 'hardBreak', marks } : { type: 'hardBreak' });
        break;
      case 'code_inline':
        // Код не сочетается с другой разметкой: остаётся только он.
        if (token.content) {
          out.push(text(token.content, [{ type: 'code' }]));
        }
        break;
      case 'em_open':
        open({ type: 'italic' });
        break;
      case 'strong_open':
        open({ type: 'bold' });
        break;
      case 's_open':
        open({ type: 'strike' });
        break;
      case 'em_close':
      case 'strong_close':
      case 's_close':
      case 'link_close':
        close();
        break;
      case 'link_open': {
        const href = token.attrGet('href') ?? '';
        // Не http(s), длиннее 2048 — текст без ссылки; title отбрасывается.
        open(isRichTextLinkHref(href) ? { type: 'link', attrs: { href } } : null);
        break;
      }
      case 'image': {
        const src = String(token.attrGet('src') ?? '');
        const caption = altText(token.children ?? []).trim();
        if (isRichTextLinkHref(src) && !inLink()) {
          // Внешняя картинка — ссылка: текст — подпись, без подписи — адрес.
          out.push(text(caption || src, withMark(marks, { type: 'link', attrs: { href: src } })));
        } else {
          // Картинку внутри текста, чужое вложение и прочие адреса сервер не
          // примет: остаётся подпись, без подписи — сам адрес, а не пустота.
          out.push(text(caption || src, marks));
        }
        break;
      }
      case 'html_inline':
        if (BREAK_TAG.test(token.content.trim())) {
          out.push(marks.length > 0 ? { type: 'hardBreak', marks } : { type: 'hardBreak' });
        } else {
          out.push(text(token.content, marks));
        }
        break;
      case 'ambt_task':
        // В подписи ссылки запись остаётся текстом целиком, как у сервера.
        out.push(
          inLink()
            ? text(token.markup, marks)
            : withAtomMarks({ type: 'taskRef', attrs: { key: token.content } }, marks),
        );
        break;
      case 'ambt_page':
        out.push(
          inLink()
            ? text(token.markup, marks)
            : withAtomMarks({ type: 'pageRef', attrs: { number: token.content } }, marks),
        );
        break;
      case 'ambt_message':
        out.push(
          inLink()
            ? text(token.markup, marks)
            : withAtomMarks({ type: 'messageRef', attrs: { id: token.content } }, marks),
        );
        break;
      case 'ambt_channel':
        out.push(
          options.channelMention && !inLink()
            ? withAtomMarks({ type: 'channelMention' }, marks)
            : text(token.markup, marks),
        );
        break;
      case 'ambt_department':
        out.push(
          options.knowsDepartment?.(token.content) && !inLink()
            ? withAtomMarks({ type: 'departmentMention', attrs: { id: token.content } }, marks)
            : text(token.markup, marks),
        );
        break;
      case 'ambt_mention':
        out.push(
          options.knowsPerson?.(token.content)
            ? withAtomMarks({ type: 'mention', attrs: { id: token.content } }, marks)
            : text(token.markup, marks),
        );
        break;
      default:
        // Чужой строчный токен — его текст, чтобы ничего не пропало.
        if (token.content) {
          out.push(text(token.content, marks));
        }
    }
  }
  return mergeText(out);
};

const withAtomMarks = (node: RichTextJSON, marks: Mark[]): RichTextJSON =>
  marks.length > 0 ? { ...node, marks } : node;

const paragraph = (content: RichTextJSON[]): RichTextJSON =>
  content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' };

/** Текст с переводами строк — строки через `hardBreak` (вне кода `\n` нет). */
const lines = (value: string): RichTextJSON[] => {
  const out: RichTextJSON[] = [];
  value.split('\n').forEach((line, index) => {
    if (index > 0) {
      out.push({ type: 'hardBreak' });
    }
    if (line) {
      out.push({ type: 'text', text: line });
    }
  });
  return out;
};

/**
 * Картинка вложения, стоящая одна в абзаце, — узел `image`, как у сервера
 * (`soleImage`): title `"small"` — ширина «Меньше». Только если потребитель
 * знает вложение этой страницы; иначе — `null`, и абзац разбирается текстом.
 */
const soleAttachmentImage = (
  children: readonly Token[],
  { knowsAttachment }: RichTextMarkdownOptions,
): RichTextJSON | null => {
  const [token, ...rest] = children;
  if (!knowsAttachment || !token || token.type !== 'image' || rest.length > 0) {
    return null;
  }
  const src = String(token.attrGet('src') ?? '');
  const id = src.startsWith(ATTACHMENT) ? src.slice(ATTACHMENT.length) : '';
  const caption = altText(token.children ?? []);
  if (!UUID.test(id) || [...caption].length > CAPTION_MAX || !knowsAttachment(id)) {
    return null;
  }
  return {
    type: 'image',
    attrs: {
      attachmentId: id,
      width: String(token.attrGet('title') ?? '') === 'small' ? 'small' : 'full',
      caption: caption || null,
    },
  };
};

/** Узел и его закрывающий токен: блоки между ними — содержимое. */
const findClose = (tokens: readonly Token[], from: number): number => {
  let level = 0;
  for (let i = from; i < tokens.length; i += 1) {
    level += tokens[i]?.nesting ?? 0;
    if (level === 0) {
      return i;
    }
  }
  return tokens.length - 1;
};

/** Абзацы из любых блоков: для пункта чек-листа, где разрешены только они. */
const flattenToParagraphs = (blocks: RichTextJSON[]): RichTextJSON[] => {
  const out: RichTextJSON[] = [];
  for (const block of blocks) {
    if (block.type === 'paragraph' || block.type === 'heading') {
      out.push(paragraph(block.content ?? []));
    } else if (block.type === 'codeBlock') {
      out.push(paragraph(lines(block.content?.[0]?.text ?? '')));
    } else if (block.type === 'image') {
      // Картинка — подпись, без подписи — сам адрес (ревью kit#144).
      const caption = typeof block.attrs?.caption === 'string' ? block.attrs.caption : '';
      out.push(
        paragraph([{ type: 'text', text: caption || `${ATTACHMENT}${block.attrs?.attachmentId}` }]),
      );
    } else if (block.type === 'horizontalRule') {
      out.push(paragraph([{ type: 'text', text: '---' }]));
    } else if (block.content) {
      out.push(...flattenToParagraphs(block.content));
    }
  }
  return out;
};

const startsWithTask = (item: RichTextJSON): boolean => {
  const first = item.content?.[0];
  const head = first?.type === 'paragraph' ? first.content?.[0] : undefined;
  return head?.type === 'text' && !head.marks && TASK_PREFIX.test(head.text ?? '');
};

/** Снять `[ ]` / `[x]` с начала первого абзаца пункта. */
const stripTask = (item: RichTextJSON): { checked: boolean; blocks: RichTextJSON[] } => {
  const [first, ...rest] = item.content ?? [];
  const [head, ...inline] = first?.content ?? [];
  const match = TASK_PREFIX.exec(head?.text ?? '');
  const tail = (head?.text ?? '').slice(match?.[0].length ?? 0);
  const content = tail ? [{ ...head, text: tail } as RichTextJSON, ...inline] : inline;
  return {
    checked: (match?.[1] ?? ' ') !== ' ',
    blocks: [paragraph(content), ...rest],
  };
};

const convertBlocks = (
  tokens: readonly Token[],
  options: RichTextMarkdownOptions,
): RichTextJSON[] => {
  const out: RichTextJSON[] = [];
  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i] as Token;
    switch (token.type) {
      case 'paragraph_open': {
        const inline = tokens[i + 1];
        const image = soleAttachmentImage(inline?.children ?? [], options);
        out.push(image ?? paragraph(convertInline(inline?.children ?? [], options)));
        i = findClose(tokens, i) + 1;
        continue;
      }
      case 'heading_open': {
        const inline = tokens[i + 1];
        // h4–h6 — h3: глубже третьего уровня в схеме нет.
        const level = Math.min(Number(token.tag.slice(1)) || 1, 3);
        const content = convertInline(inline?.children ?? [], options);
        out.push({ type: 'heading', attrs: { level }, ...(content.length > 0 ? { content } : {}) });
        i = findClose(tokens, i) + 1;
        continue;
      }
      case 'blockquote_open': {
        const end = findClose(tokens, i);
        const content = convertBlocks(tokens.slice(i + 1, end), options);
        out.push({ type: 'blockquote', content: content.length > 0 ? content : [paragraph([])] });
        i = end + 1;
        continue;
      }
      case 'bullet_list_open':
      case 'ordered_list_open': {
        const end = findClose(tokens, i);
        out.push(convertList(token, tokens.slice(i + 1, end), options));
        i = end + 1;
        continue;
      }
      case 'fence':
      case 'code_block': {
        const info = token.type === 'fence' ? token.info.trim().toLowerCase() : '';
        const code = token.content.replace(/\n$/, '');
        out.push({
          type: 'codeBlock',
          attrs: { language: CODE_LANGUAGE.test(info) ? info : null },
          ...(code ? { content: [{ type: 'text', text: code }] } : {}),
        });
        break;
      }
      case 'hr':
        out.push({ type: 'horizontalRule' });
        break;
      case 'html_block': {
        const value = token.content.replace(/\n$/, '');
        out.push(
          BREAK_TAG.test(value.trim())
            ? paragraph([{ type: 'hardBreak' }])
            : paragraph(lines(value)),
        );
        break;
      }
      case 'table_open': {
        const end = findClose(tokens, i);
        out.push(convertTable(tokens.slice(i + 1, end), options));
        i = end + 1;
        continue;
      }
      default:
        break;
    }
    i += 1;
  }
  return out;
};

const convertList = (
  open: Token,
  inner: readonly Token[],
  options: RichTextMarkdownOptions,
): RichTextJSON => {
  const items: RichTextJSON[] = [];
  let i = 0;
  while (i < inner.length) {
    const token = inner[i] as Token;
    if (token.type === 'list_item_open') {
      const end = findClose(inner, i);
      const blocks = convertBlocks(inner.slice(i + 1, end), options);
      // Пункт начинается с абзаца (`paragraph block*`): пустой или с блока — абзац спереди.
      const content = blocks[0]?.type === 'paragraph' ? blocks : [paragraph([]), ...blocks];
      items.push({ type: 'listItem', content });
      i = end + 1;
      continue;
    }
    i += 1;
  }
  const ordered = open.type === 'ordered_list_open';
  if (!ordered && items.length > 0 && items.every(startsWithTask)) {
    return {
      type: 'taskList',
      content: items.map((item) => {
        const { checked, blocks } = stripTask(item);
        // В пункте чек-листа — только абзацы: вложенное становится ими.
        return { type: 'taskItem', attrs: { checked }, content: flattenToParagraphs(blocks) };
      }),
    };
  }
  if (ordered) {
    const start = Number(open.attrGet('start') ?? 1);
    return { type: 'orderedList', attrs: { start }, content: items };
  }
  return { type: 'bulletList', content: items };
};

/** Таблица: первая строка — заголовки, ячейка — один абзац; выравнивание не переносится. */
const convertTable = (inner: readonly Token[], options: RichTextMarkdownOptions): RichTextJSON => {
  const rows: RichTextJSON[] = [];
  let row: RichTextJSON[] | null = null;
  for (let i = 0; i < inner.length; i += 1) {
    const token = inner[i] as Token;
    if (token.type === 'tr_open') {
      row = [];
    } else if (token.type === 'tr_close' && row) {
      const header = rows.length === 0;
      rows.push({
        type: 'tableRow',
        content: row.map((cell) => ({
          type: header ? 'tableHeader' : 'tableCell',
          attrs: { colspan: 1, rowspan: 1, colwidth: null },
          content: [cell],
        })),
      });
      row = null;
    } else if ((token.type === 'th_open' || token.type === 'td_open') && row) {
      const inline = inner[i + 1];
      row.push(
        paragraph(inline?.type === 'inline' ? convertInline(inline.children ?? [], options) : []),
      );
    }
  }
  return { type: 'table', content: rows };
};

/** Длина серии `char`, начиная с `from` (`runLen` в `doc/md_parse.go`). */
const runLength = (line: string, from: number, char: string): number => {
  let n = 0;
  while (line[from + n] === char) {
    n += 1;
  }
  return n;
};

/** Начало ближайшей серии ровно из `k` обратных кавычек не раньше `from`; -1 — нет (`closingRun`). */
const closingRun = (line: string, from: number, k: number): number => {
  for (let j = from; j < line.length; ) {
    if (line[j] !== '`') {
      j += 1;
      continue;
    }
    const n = runLength(line, j, '`');
    if (n === k) {
      return j;
    }
    j += n;
  }
  return -1;
};

/**
 * В строке таблицы неэкранированный `|` стоит внутри кодового спана —
 * `pipeInCodeSpan` из `ambt_proto/doc/md_parse.go`, построчно тот же. По GFM
 * такой `|` делит ячейку раньше разбора кода: спан рвётся, ячейки сверх шапки
 * отбрасываются, и хвост строки пропадал бы молча. Сервер такую строку
 * отвергает (`table cell code`); вставка, как и для прочих отказов сервера, идёт
 * тогда простым текстом (ревью kit#144). Спан — по правилу CommonMark: серия из
 * k обратных кавычек без `\` перед ней закрывается ближайшей серией ровно из k.
 */
export const hasPipeInCodeSpan = (line: string): boolean => {
  for (let i = 0; i < line.length; ) {
    if (line[i] === '\\') {
      i += 2;
      continue;
    }
    if (line[i] !== '`') {
      i += 1;
      continue;
    }
    const k = runLength(line, i, '`');
    const end = closingRun(line, i + k, k);
    if (end < 0) {
      i += k;
      continue;
    }
    for (let j = i + k; j < end; j += 1) {
      if (line[j] === '|' && line[j - 1] !== '\\') {
        return true;
      }
    }
    i = end + k;
  }
  return false;
};

/**
 * Разобрать Markdown в документ. Результат — JSON схемы до проверки: дальше
 * его проводят через схему редактора, `cleanFragment` и профиль. `null` — текст
 * разбирать нельзя, и вставка идёт простым текстом: голый `|` в коде ячейки.
 *
 * `|` в таблице — как у GFM и сервера: делит ячейку, если перед ним нет `\`;
 * `\|` внутри кода остаётся в ячейке. Строки таблиц — у самого markdown-it
 * (`table_open.map`): он уже учёл цитаты, списки и ограды.
 */
export const parseRichTextMarkdown = (
  source: string,
  options: RichTextMarkdownOptions = {},
): RichTextJSON | null => {
  parser ??= createParser();
  const normalized = source.replace(/\r\n?/g, '\n');
  const tokens = parser.parse(normalized, {});
  const lines = normalized.split('\n');
  for (const token of tokens) {
    if (token.type === 'table_open' && token.map) {
      const [from, to] = token.map;
      if (lines.slice(from, to).some(hasPipeInCodeSpan)) {
        return null;
      }
    }
  }
  const content = convertBlocks(tokens, options);
  return content.length > 0 ? { type: 'doc', content } : { type: 'doc', content: [paragraph([])] };
};
