import type {
  RichTextImageWidth,
  RichTextIssue,
  RichTextJSON,
  RichTextMarkJSON,
  RichTextProfile,
} from './model/types';

/**
 * Белый список документа вики (ADR-067, решение 6): та же таблица, что у
 * svc-wiki (`internal/doc`) и MCP. Здесь — проверка JSON без TipTap: тесты
 * схемы редактора и эталонные фикстуры сверяются с ней, а не с самим TipTap.
 */

/** Наибольшая вложенность узлов документа. */
export const RICH_TEXT_MAX_DEPTH = 16;

/** Ссылка — только http(s), до 2048 знаков. */
export const RICH_TEXT_LINK_MAX = 2048;
const LINK_HREF = /^https?:\/\/\S+$/;
/**
 * Пробел Unicode (`Zs`, в том числе NBSP), разделитель строки и абзаца и символ
 * формата (`Cf`: bidi U+202A–202E и U+2066–2069, нулевой ширины, BOM) — адрес
 * с ними показывался бы перевёрнутым или с невидимой вставкой. Правило записи
 * `doc.ValidHrefOnWrite` (ADR-078, решение 6, «Обновлено 2026-12-11»; AMBT-460),
 * то же, что у внешней ссылки (`externalHref.ts`, `space` и `format`).
 */
const LINK_INVISIBLE = /[\p{Zs}\p{Zl}\p{Zp}\p{Cf}]/u;

/** В адресе есть пробел или невидимый символ (`LINK_INVISIBLE`). */
export const hasRichTextLinkInvisible = (href: string): boolean => LINK_INVISIBLE.test(href);

/** Наибольший `start` нумерованного списка — как у svc-wiki. */
export const RICH_TEXT_LIST_START_MAX = 999_999_999;

/** Подпись картинки — до 300 знаков. */
export const RICH_TEXT_CAPTION_MAX = 300;

/** Язык блока кода: пусто или `[a-z0-9+#-]{1,20}`. */
const CODE_LANGUAGE = /^[a-z0-9+#-]{1,20}$/;

/** Ключ задачи трекера: «DEV-14». */
export const TASK_KEY_PATTERN = /^[A-Z][A-Z0-9]{1,9}-[1-9]\d{0,17}$/;

/**
 * Номер страницы вики в организации — строкой, как в `/wiki/p/<номер>` и на
 * проводе (ADR-074, решение 7).
 */
export const WIKI_PAGE_NUMBER_PATTERN = /^[1-9][0-9]{0,17}$/;

/**
 * Идентификатор сообщения чата в `messageRef` и `[[chat:<uuid>]]` (ADR-099, решение 7) — UUID в
 * нижнем регистре, как id человека и вложения.
 */
export const MESSAGE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Предел разных сообщений в одном тексте (`doc.MaxMessageRefsPerText`, ambt_proto#64): с запасом в
 * одну пачку `message-briefs` (до 100). Профиль его не проверяет — держат сервисы, которые сохраняют
 * текст, и ремоуты до отправки.
 */
export const MAX_MESSAGE_REFS_PER_TEXT = 50;

/** Идентификатор человека и вложения — UUID в нижнем регистре. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Растровые типы картинки в тексте (ADR-068, решения 5 и 8; ADR-090, решение 7):
 * узлом `image` становятся только они. SVG, HEIC, BMP и прочие `image/*` —
 * файлы во «Вложениях»: сервер отверг бы такой узел.
 */
export const RICH_TEXT_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
] as const;

/** Файл встаёт в текст картинкой: растр из `RICH_TEXT_IMAGE_TYPES`. */
export const isRichTextImageFile = (file: { type: string }): boolean =>
  (RICH_TEXT_IMAGE_TYPES as readonly string[]).includes(file.type.toLowerCase());

export const RICH_TEXT_IMAGE_WIDTHS = [
  'full',
  'small',
] as const satisfies readonly RichTextImageWidth[];

/**
 * Управляющие символы, U+2028/2029/FEFF и U+FFFD (след неверного UTF-8) — не
 * печатный текст; перевод строки — только в блоке кода, табуляция — везде, как у
 * Go-пакета `ambt_proto/doc` (ADR-078, решение 6).
 */
// biome-ignore lint/suspicious/noControlCharactersInRegex: ищем именно управляющие символы
const NON_PRINTABLE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u2028\u2029\uFEFF\uFFFD]/;
const NON_PRINTABLE_INLINE = /\n/;

export const isRichTextLinkHref = (href: unknown): href is string =>
  typeof href === 'string' &&
  href.length <= RICH_TEXT_LINK_MAX &&
  LINK_HREF.test(href) &&
  !hasRichTextLinkInvisible(href);

/** Текст без управляющих символов; `\n` — только в блоке кода. */
export const isPrintableRichText = (text: string, inCode = false): boolean =>
  !NON_PRINTABLE.test(text) && (inCode || !NON_PRINTABLE_INLINE.test(text));

const BLOCKS = new Set([
  'paragraph',
  'heading',
  'bulletList',
  'orderedList',
  'taskList',
  'blockquote',
  'codeBlock',
  'horizontalRule',
  'table',
  'image',
]);
const INLINE = new Set(['text', 'hardBreak', 'mention', 'taskRef', 'pageRef', 'messageRef']);
/**
 * Строчные узлы профиля `chat`: сверх общего набора — групповые упоминания `departmentMention`
 * (`@[dept:<uuid>]`) и `channelMention` (`@[channel]`, ADR-104, решение 1). Вне чата групповых адресатов
 * нет: у задачи и страницы их не бывает, сервер такой JSON отвергает (`doc.chatOnly`).
 */
const CHAT_INLINE = new Set([...INLINE, 'departmentMention', 'channelMention']);
const MARKS = new Set(['bold', 'italic', 'strike', 'code', 'link']);

type Check = (node: RichTextJSON, path: string, depth: number) => void;

/**
 * Блоки профиля. С ADR-090 (решение 7) у трекера тот же список, что у вики, —
 * с картинкой; профили расходятся только потолками. Таблица остаётся: так же
 * устроен `allowImage` Go-пакета `ambt_proto/doc`.
 */
/**
 * Блоки профиля `chat` (ADR-099, решение 2): абзацы, списки, цитата и блок кода — без заголовков,
 * чек-листов, таблиц, картинок и линии. Строчный набор тот же, что у остальных профилей.
 */
const CHAT_BLOCKS: ReadonlySet<string> = new Set([
  'paragraph',
  'bulletList',
  'orderedList',
  'blockquote',
  'codeBlock',
]);

const PROFILE_BLOCKS: Record<RichTextProfile, ReadonlySet<string>> = {
  wiki: BLOCKS,
  tracker: BLOCKS,
  chat: CHAT_BLOCKS,
};

/**
 * Нарушения белого списка; пустой список — документ проходит. Путь —
 * `content[2].content[0]`, конструкция — имя узла, метки или атрибута.
 * Профиль `tracker` (описание и комментарий задачи, ADR-078, решение 2) — тот же
 * список, с картинкой (ADR-090, решение 7): что `attachmentId` — файл этой
 * задачи, проверяет сервер, а не схема.
 */
export const checkRichTextDocument = (
  doc: RichTextJSON,
  { profile = 'wiki' }: { profile?: RichTextProfile } = {},
): RichTextIssue[] => {
  const blocks = PROFILE_BLOCKS[profile];
  const inlineTypes = profile === 'chat' ? CHAT_INLINE : INLINE;
  const issues: RichTextIssue[] = [];
  const fail = (path: string, construct: string): void => {
    issues.push({ path, construct });
  };

  const attrsOnly = (
    node: RichTextJSON,
    path: string,
    allowed: readonly string[],
  ): Record<string, unknown> => {
    const attrs = node.attrs ?? {};
    for (const key of Object.keys(attrs)) {
      if (!allowed.includes(key)) {
        fail(`${path}.attrs.${key}`, `${node.type}.${key}`);
      }
    }
    return attrs;
  };

  const children = (node: RichTextJSON): readonly RichTextJSON[] => node.content ?? [];

  const each = (node: RichTextJSON, path: string, depth: number, check: Check): void => {
    children(node).forEach((child, index) => {
      check(child, `${path}.content[${index}]`, depth + 1);
    });
  };

  const noContent = (node: RichTextJSON, path: string): void => {
    if (node.content !== undefined && node.content.length > 0) {
      fail(`${path}.content`, `${node.type}.content`);
    }
  };

  const checkMarks = (marks: readonly RichTextMarkJSON[], path: string): void => {
    const types = marks.map((mark) => mark.type);
    if (types.includes('code') && types.length > 1) {
      fail(`${path}.marks`, 'code+mark');
    }
    marks.forEach((mark, index) => {
      const at = `${path}.marks[${index}]`;
      if (!MARKS.has(mark.type)) {
        fail(at, mark.type);
        return;
      }
      const attrs = mark.attrs ?? {};
      const keys = Object.keys(attrs);
      if (mark.type === 'link') {
        for (const key of keys.filter((k) => k !== 'href')) {
          fail(`${at}.attrs.${key}`, `link.${key}`);
        }
        if (!isRichTextLinkHref(attrs.href)) {
          fail(`${at}.attrs.href`, 'link.href');
        }
      } else if (keys.length > 0) {
        fail(`${at}.attrs`, `${mark.type}.attrs`);
      }
    });
  };

  const inline =
    (inCode: boolean): Check =>
    (node, path, depth) => {
      if (depth > RICH_TEXT_MAX_DEPTH) {
        fail(path, 'depth');
        return;
      }
      if (inCode && node.type !== 'text') {
        fail(path, `codeBlock.${node.type}`);
        return;
      }
      if (!inlineTypes.has(node.type)) {
        fail(path, node.type);
        return;
      }
      // Метки бывают и у строчных атомов: жирный поверх упоминания ProseMirror
      // ставит и на него. Правила те же, что у текста, — и ссылка тоже только
      // http(s).
      if (node.type !== 'text') {
        checkMarks(node.marks ?? [], path);
      }
      switch (node.type) {
        case 'text': {
          attrsOnly(node, path, []);
          if (typeof node.text !== 'string' || node.text.length === 0) {
            fail(`${path}.text`, 'text.empty');
          } else if (!isPrintableRichText(node.text, inCode)) {
            fail(`${path}.text`, 'text.printable');
          }
          if (inCode && node.marks !== undefined && node.marks.length > 0) {
            fail(`${path}.marks`, 'codeBlock.marks');
          } else {
            checkMarks(node.marks ?? [], path);
          }
          return;
        }
        case 'hardBreak':
          attrsOnly(node, path, []);
          return;
        case 'mention': {
          const { id } = attrsOnly(node, path, ['id']);
          if (typeof id !== 'string' || !UUID.test(id)) {
            fail(`${path}.attrs.id`, 'mention.id');
          }
          noContent(node, path);
          return;
        }
        case 'departmentMention': {
          const { id } = attrsOnly(node, path, ['id']);
          if (typeof id !== 'string' || !UUID.test(id)) {
            fail(`${path}.attrs.id`, 'departmentMention.id');
          }
          noContent(node, path);
          return;
        }
        case 'channelMention':
          attrsOnly(node, path, []);
          noContent(node, path);
          return;
        case 'taskRef': {
          const { key } = attrsOnly(node, path, ['key']);
          if (typeof key !== 'string' || !TASK_KEY_PATTERN.test(key)) {
            fail(`${path}.attrs.key`, 'taskRef.key');
          }
          noContent(node, path);
          return;
        }
        case 'pageRef': {
          const { number } = attrsOnly(node, path, ['number']);
          if (typeof number !== 'string' || !WIKI_PAGE_NUMBER_PATTERN.test(number)) {
            fail(`${path}.attrs.number`, 'pageRef.number');
          }
          noContent(node, path);
          return;
        }
        case 'messageRef': {
          const { id } = attrsOnly(node, path, ['id']);
          if (typeof id !== 'string' || !MESSAGE_ID_PATTERN.test(id)) {
            fail(`${path}.attrs.id`, 'messageRef.id');
          }
          noContent(node, path);
          return;
        }
      }
    };

  const paragraph: Check = (node, path, depth) => {
    if (node.type !== 'paragraph') {
      fail(path, node.type);
      return;
    }
    attrsOnly(node, path, []);
    each(node, path, depth, inline(false));
  };

  const atLeastOne = (node: RichTextJSON, path: string): boolean => {
    if (children(node).length === 0) {
      fail(`${path}.content`, `${node.type}.empty`);
      return false;
    }
    return true;
  };

  const block: Check = (node, path, depth) => {
    if (depth > RICH_TEXT_MAX_DEPTH) {
      fail(path, 'depth');
      return;
    }
    if (!blocks.has(node.type)) {
      fail(path, node.type);
      return;
    }
    switch (node.type) {
      case 'paragraph':
        paragraph(node, path, depth);
        return;
      case 'heading': {
        const { level } = attrsOnly(node, path, ['level']);
        if (level !== 1 && level !== 2 && level !== 3) {
          fail(`${path}.attrs.level`, 'heading.level');
        }
        each(node, path, depth, inline(false));
        return;
      }
      case 'bulletList':
      case 'orderedList': {
        const { start } = attrsOnly(node, path, node.type === 'orderedList' ? ['start'] : []);
        if (
          node.type === 'orderedList' &&
          start !== undefined &&
          !(
            typeof start === 'number' &&
            Number.isInteger(start) &&
            start >= 0 &&
            start <= RICH_TEXT_LIST_START_MAX
          )
        ) {
          fail(`${path}.attrs.start`, 'orderedList.start');
        }
        if (atLeastOne(node, path)) {
          each(node, path, depth, (item, at, d) => {
            if (item.type !== 'listItem') {
              fail(at, item.type);
              return;
            }
            attrsOnly(item, at, []);
            const [first, ...rest] = children(item);
            if (!first) {
              fail(`${at}.content`, 'listItem.empty');
              return;
            }
            paragraph(first, `${at}.content[0]`, d + 1);
            rest.forEach((child, index) => {
              block(child, `${at}.content[${index + 1}]`, d + 1);
            });
          });
        }
        return;
      }
      case 'taskList':
        attrsOnly(node, path, []);
        if (atLeastOne(node, path)) {
          each(node, path, depth, (item, at, d) => {
            if (item.type !== 'taskItem') {
              fail(at, item.type);
              return;
            }
            const { checked } = attrsOnly(item, at, ['checked']);
            if (typeof checked !== 'boolean') {
              fail(`${at}.attrs.checked`, 'taskItem.checked');
            }
            if (atLeastOne(item, at)) {
              each(item, at, d, paragraph);
            }
          });
        }
        return;
      case 'blockquote':
        attrsOnly(node, path, []);
        if (atLeastOne(node, path)) {
          each(node, path, depth, block);
        }
        return;
      case 'codeBlock': {
        const { language } = attrsOnly(node, path, ['language']);
        if (
          language !== undefined &&
          language !== null &&
          language !== '' &&
          !(typeof language === 'string' && CODE_LANGUAGE.test(language))
        ) {
          fail(`${path}.attrs.language`, 'codeBlock.language');
        }
        each(node, path, depth, inline(true));
        return;
      }
      case 'horizontalRule':
        attrsOnly(node, path, []);
        noContent(node, path);
        return;
      case 'image': {
        const { attachmentId, width, caption } = attrsOnly(node, path, [
          'attachmentId',
          'width',
          'caption',
        ]);
        if (typeof attachmentId !== 'string' || !UUID.test(attachmentId)) {
          fail(`${path}.attrs.attachmentId`, 'image.attachmentId');
        }
        if (!RICH_TEXT_IMAGE_WIDTHS.some((w) => w === width)) {
          fail(`${path}.attrs.width`, 'image.width');
        }
        if (
          caption !== undefined &&
          caption !== null &&
          !(
            typeof caption === 'string' &&
            [...caption].length <= RICH_TEXT_CAPTION_MAX &&
            isPrintableRichText(caption)
          )
        ) {
          fail(`${path}.attrs.caption`, 'image.caption');
        }
        noContent(node, path);
        return;
      }
      case 'table':
        checkTable(node, path, depth);
        return;
    }
  };

  const checkTable = (node: RichTextJSON, path: string, depth: number): void => {
    attrsOnly(node, path, []);
    if (!atLeastOne(node, path)) {
      return;
    }
    let width: number | null = null;
    children(node).forEach((row, rowIndex) => {
      const at = `${path}.content[${rowIndex}]`;
      if (row.type !== 'tableRow') {
        fail(at, row.type);
        return;
      }
      attrsOnly(row, at, []);
      const cells = children(row);
      if (width === null) {
        width = cells.length;
      } else if (cells.length !== width) {
        fail(`${at}.content`, 'table.rectangular');
      }
      const cellType = rowIndex === 0 ? 'tableHeader' : 'tableCell';
      cells.forEach((cell, cellIndex) => {
        const cellAt = `${at}.content[${cellIndex}]`;
        if (cell.type !== cellType) {
          fail(cellAt, `table.${cell.type}`);
          return;
        }
        const { colspan, rowspan, colwidth } = attrsOnly(cell, cellAt, [
          'colspan',
          'rowspan',
          'colwidth',
        ]);
        if (colspan !== undefined && colspan !== 1) {
          fail(`${cellAt}.attrs.colspan`, `${cell.type}.colspan`);
        }
        if (rowspan !== undefined && rowspan !== 1) {
          fail(`${cellAt}.attrs.rowspan`, `${cell.type}.rowspan`);
        }
        if (colwidth !== undefined && colwidth !== null) {
          fail(`${cellAt}.attrs.colwidth`, `${cell.type}.colwidth`);
        }
        const content = children(cell);
        const [only] = content;
        if (content.length !== 1 || !only) {
          fail(`${cellAt}.content`, `${cell.type}.content`);
          return;
        }
        paragraph(only, `${cellAt}.content[0]`, depth + 3);
      });
    });
  };

  // У блоков, строк и ячеек меток не бывает вовсе.
  const blockMarks = (node: RichTextJSON, path: string): void => {
    // Строчные узлы чата вне чата — отказ в `inline`, один раз: метки на них не второй отказ.
    if (CHAT_INLINE.has(node.type)) {
      return;
    }
    if (node.marks !== undefined && node.marks.length > 0) {
      fail(`${path}.marks`, `${node.type}.marks`);
    }
    children(node).forEach((child, index) => {
      blockMarks(child, `${path}.content[${index}]`);
    });
  };

  if (doc.type !== 'doc') {
    fail('', doc.type);
    return issues;
  }
  blockMarks(doc, 'doc');
  attrsOnly(doc, '', []);
  if (children(doc).length === 0) {
    fail('content', 'doc.empty');
    return issues;
  }
  children(doc).forEach((child, index) => {
    block(child, `content[${index}]`, 1);
  });
  return issues;
};
