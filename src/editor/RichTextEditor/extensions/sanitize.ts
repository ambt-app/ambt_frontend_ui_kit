import { Extension } from '@tiptap/core';
import { Fragment, type Node as PMNode, type Schema, Slice } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';

// biome-ignore lint/suspicious/noControlCharactersInRegex: вычищаем именно управляющие символы
const CONTROL = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u2028\u2029\uFEFF\uFFFD]/g;
const CODE_LANGUAGE = /^[a-z0-9+#-]{1,20}$/;

/** Текст без управляющих символов; вне кода табуляция и перевод строки — пробел. */
export const cleanText = (text: string, inCode: boolean): string => {
  const kept = text.replace(CONTROL, '');
  return inCode ? kept : kept.replace(/[\t\n\r]/g, ' ');
};

/**
 * Таблица из буфера — по схеме (ADR-067, решение 6): первая строка —
 * заголовки, остальные — ячейки, без ширин. Объединённые ячейки или неровные
 * строки прямоугольной таблицей не станут — такая таблица вставляется
 * абзацами своих ячеек, текст не теряется.
 */
const normalizeTable = (table: PMNode, schema: Schema): PMNode[] => {
  const rows: PMNode[] = [];
  table.forEach((row) => {
    rows.push(row);
  });
  const width = rows[0]?.childCount ?? 0;
  let rectangular = width > 0;
  for (const row of rows) {
    if (row.childCount !== width) {
      rectangular = false;
    }
    row.forEach((cell) => {
      if (cell.attrs.colspan !== 1 || cell.attrs.rowspan !== 1) {
        rectangular = false;
      }
    });
  }
  const { tableHeader, tableCell, tableRow, paragraph } = schema.nodes;
  if (!rectangular || !tableHeader || !tableCell || !tableRow || !paragraph) {
    const paragraphs: PMNode[] = [];
    table.descendants((node) => {
      if (node.type === paragraph) {
        if (node.childCount > 0) {
          paragraphs.push(node);
        }
        return false;
      }
      return true;
    });
    return paragraphs;
  }
  const rebuilt = rows.map((row, index) => {
    const type = index === 0 ? tableHeader : tableCell;
    const cells: PMNode[] = [];
    row.forEach((cell) => {
      const filled = type.createAndFill({ colspan: 1, rowspan: 1, colwidth: null }, cell.content);
      if (filled) {
        cells.push(filled);
      }
    });
    return tableRow.create(null, cells);
  });
  return [table.type.create(null, rebuilt)];
};

export const cleanFragment = (fragment: Fragment, schema: Schema, inCode: boolean): Fragment => {
  const nodes: PMNode[] = [];
  fragment.forEach((node) => {
    if (node.isText) {
      const text = cleanText(node.text ?? '', inCode);
      if (text) {
        nodes.push(schema.text(text, node.marks));
      }
      return;
    }
    if (node.type.name === 'table') {
      nodes.push(...normalizeTable(node.copy(cleanFragment(node.content, schema, false)), schema));
      return;
    }
    const code = node.type.spec.code === true;
    let attrs = node.attrs;
    if (node.type.name === 'codeBlock') {
      const language =
        typeof node.attrs.language === 'string' ? node.attrs.language.toLowerCase() : null;
      attrs = {
        ...node.attrs,
        language: language && CODE_LANGUAGE.test(language) ? language : null,
      };
    }
    nodes.push(node.type.create(attrs, cleanFragment(node.content, schema, code), node.marks));
  });
  return Fragment.fromArray(nodes);
};

/**
 * Вставка из буфера чистится до белого списка (ADR-067, решение 6). Чужие узлы
 * и метки отсекает сама схема при разборе HTML; здесь — то, что схема
 * пропустила бы: управляющие символы в тексте, неверный язык блока кода и
 * таблица не той формы.
 */
export const RichTextSanitize = Extension.create({
  name: 'richTextSanitize',

  addProseMirrorPlugins() {
    const { schema } = this.editor;
    return [
      new Plugin({
        key: new PluginKey('richTextSanitize'),
        props: {
          transformPasted: (slice) =>
            new Slice(cleanFragment(slice.content, schema, false), slice.openStart, slice.openEnd),
        },
      }),
    ];
  },
});

/** id картинок документа: перенос своей картинки мышью — не чужая картинка. */
const imageIds = (doc: PMNode): Set<string> => {
  const ids = new Set<string>();
  doc.descendants((node) => {
    if (node.type.name === 'image' && typeof node.attrs.attachmentId === 'string') {
      ids.add(node.attrs.attachmentId);
    }
    return node.isBlock;
  });
  return ids;
};

/**
 * Картинка с чужим id (страница вики, другая задача) — абзацем подписи, без
 * подписи — ничем; в узле, где нужен хотя бы один блок, — пустым абзацем.
 */
const dropForeignImages = (
  fragment: Fragment,
  schema: Schema,
  keep: (id: string) => boolean,
): Fragment => {
  const nodes: PMNode[] = [];
  fragment.forEach((node) => {
    if (node.type.name === 'image') {
      const id = typeof node.attrs.attachmentId === 'string' ? node.attrs.attachmentId : '';
      if (keep(id)) {
        nodes.push(node);
        return;
      }
      const caption = cleanText(
        typeof node.attrs.caption === 'string' ? node.attrs.caption : '',
        false,
      );
      const { paragraph } = schema.nodes;
      if (caption && paragraph) {
        nodes.push(paragraph.create(null, schema.text(caption)));
      }
      return;
    }
    if (node.isTextblock || node.isLeaf) {
      nodes.push(node);
      return;
    }
    let content = dropForeignImages(node.content, schema, keep);
    if (content.childCount === 0 && node.childCount > 0) {
      const empty = schema.nodes.paragraph?.create();
      content = empty ? Fragment.from(empty) : content;
    }
    nodes.push(node.copy(content));
  });
  return Fragment.fromArray(nodes);
};

/**
 * Трекер (ADR-090, решение 7): вставка и бросок фрагмента срезают картинку,
 * чей \`attachmentId\` — не файл этой задачи (\`knows\`, тот же резолвер, что у
 * показа) и не картинка этого же документа (перенос мышью). Подпись остаётся
 * абзацем — как прежде срезалась любая картинка (ADR-078, решение 2, AMBT-273);
 * иначе сохранение получило бы отказ сервера.
 */
export const createRichTextForeignImages = (knows: (id: string) => boolean) =>
  Extension.create({
    name: 'richTextForeignImages',

    addProseMirrorPlugins() {
      const { schema } = this.editor;
      return [
        new Plugin({
          key: new PluginKey('richTextForeignImages'),
          props: {
            transformPasted: (slice, view) => {
              let own: Set<string> | null = null;
              const keep = (id: string): boolean => {
                if (knows(id)) {
                  return true;
                }
                own ??= imageIds(view.state.doc);
                return own.has(id);
              };
              const content = dropForeignImages(slice.content, schema, keep);
              if (content.eq(slice.content)) {
                return slice;
              }
              // Картинка — лист: открытые края среза идут не через неё, глубина
              // их остаётся прежней. Срез из одной картинки без подписи — пустой.
              return content.size === 0
                ? Slice.empty
                : new Slice(content, slice.openStart, slice.openEnd);
            },
          },
        }),
      ];
    },
  });
