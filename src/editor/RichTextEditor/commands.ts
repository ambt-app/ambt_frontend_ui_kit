import type { Editor, Range } from '@tiptap/core';
import type {
  RichTextSlashBlock,
  RichTextTextStyle,
  RichTextToolbarAction,
} from '../../core/RichText';

/** Таблица вставляется 3×3, первая строка — заголовки (WK-15). */
const TABLE = { rows: 3, cols: 3, withHeaderRow: true } as const;

/** Действия, у которых есть «нажатое» состояние в панели. */
export const RICH_TEXT_TOGGLES = [
  'bold',
  'italic',
  'strike',
  'code',
  'bulletList',
  'orderedList',
  'taskList',
  'blockquote',
  'codeBlock',
  'link',
] as const satisfies readonly RichTextToolbarAction[];

export type RichTextToggle = (typeof RICH_TEXT_TOGGLES)[number];

export const isRichTextToggle = (action: RichTextToolbarAction): action is RichTextToggle =>
  RICH_TEXT_TOGGLES.some((toggle) => toggle === action);

/** Стиль текста там, где стоит каретка. */
export const resolveRichTextTextStyle = (editor: Editor): RichTextTextStyle => {
  for (const level of [1, 2, 3] as const) {
    if (editor.isActive('heading', { level })) {
      return `heading${level}`;
    }
  }
  return 'paragraph';
};

export const setRichTextTextStyle = (editor: Editor, style: RichTextTextStyle): void => {
  const chain = editor.chain().focus();
  if (style === 'paragraph') {
    chain.setParagraph().run();
    return;
  }
  chain.setHeading({ level: Number(style.slice(-1)) as 1 | 2 | 3 }).run();
};

/**
 * Кнопка панели. Ссылка, картинка и файл открывают своё (окно, выбор файла у
 * потребителя), поэтому здесь их нет.
 */
export const runRichTextToggle = (
  editor: Editor,
  action: Exclude<RichTextToggle, 'link'>,
): void => {
  const chain = editor.chain().focus();
  const run = {
    bold: () => chain.toggleBold(),
    italic: () => chain.toggleItalic(),
    strike: () => chain.toggleStrike(),
    code: () => chain.toggleCode(),
    bulletList: () => chain.toggleBulletList(),
    orderedList: () => chain.toggleOrderedList(),
    taskList: () => chain.toggleTaskList(),
    blockquote: () => chain.toggleBlockquote(),
    codeBlock: () => chain.toggleCodeBlock(),
  }[action];
  run().run();
};

export const canRunRichTextToggle = (
  editor: Editor,
  action: Exclude<RichTextToggle, 'link'>,
): boolean => {
  const can = editor.can().chain().focus();
  const check = {
    bold: () => can.toggleBold(),
    italic: () => can.toggleItalic(),
    strike: () => can.toggleStrike(),
    code: () => can.toggleCode(),
    bulletList: () => can.toggleBulletList(),
    orderedList: () => can.toggleOrderedList(),
    taskList: () => can.toggleTaskList(),
    blockquote: () => can.toggleBlockquote(),
    codeBlock: () => can.toggleCodeBlock(),
  }[action];
  return check().run();
};

export const insertRichTextTable = (editor: Editor): void => {
  editor.chain().focus().insertTable(TABLE).run();
};

/**
 * Блок из меню «/»: набранное «/…» уходит, на его месте — блок. Картинка и
 * файл — выбор у потребителя: «/…» убирается, вставит он сам после загрузки.
 */
export const runRichTextSlashBlock = (
  editor: Editor,
  block: RichTextSlashBlock,
  range: Range,
  { onInsertImage, onAttachFile }: { onInsertImage?: () => void; onAttachFile?: () => void },
): void => {
  const chain = editor.chain().focus().deleteRange(range);
  switch (block) {
    case 'heading1':
    case 'heading2':
    case 'heading3':
      chain.setHeading({ level: Number(block.slice(-1)) as 1 | 2 | 3 }).run();
      return;
    case 'bulletList':
      chain.toggleBulletList().run();
      return;
    case 'orderedList':
      chain.toggleOrderedList().run();
      return;
    case 'taskList':
      chain.toggleTaskList().run();
      return;
    case 'table':
      chain.insertTable(TABLE).run();
      return;
    case 'codeBlock':
      chain.setCodeBlock().run();
      return;
    case 'blockquote':
      chain.setBlockquote().run();
      return;
    case 'horizontalRule':
      chain.setHorizontalRule().run();
      return;
    case 'image':
      chain.run();
      onInsertImage?.();
      return;
    case 'file':
      chain.run();
      onAttachFile?.();
      return;
  }
};
