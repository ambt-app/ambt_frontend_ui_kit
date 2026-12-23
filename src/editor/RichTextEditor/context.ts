import { createContext, useContext } from 'react';
import type { RichTextEditorProps, RichTextLabels, RichTextLabelsInput } from './model/types';

/** Умолчания подписей — английские: свои потребитель передаёт из i18n. */
export const RICH_TEXT_DEFAULT_LABELS: RichTextLabels = {
  formerPerson: 'Former member',
  deletedDepartment: 'Deleted department',
  channelMention: 'channel',
  imageWidth: 'Image width',
  imageWidthFull: 'Full width',
  imageWidthSmall: 'Smaller',
  imageCaption: 'Caption — optional',
  imageMissing: 'The image was deleted',
  mentionList: 'Mention',
  mentionEmpty: 'No one found',
  mentionLoading: 'Loading…',
  mentionError: 'Could not load people',
  mentionGroupPeople: 'People',
  mentionGroupDepartments: 'Departments',
  mentionGroupAll: 'Everyone',
  mentionKeys: '',
  mentionEmptyHint: '',
  pageList: 'Link a wiki page',
  pageEmpty: 'No pages found',
  pageLoading: 'Loading…',
  pageError: 'Could not load pages',
  placeholder: 'Type “/” to choose a block',
  toolbar: 'Text formatting',
  textStyle: 'Text style',
  formattingHelp: 'Formatting help · ⌘/',
  textStyles: {
    paragraph: 'Paragraph',
    heading1: 'Heading 1',
    heading2: 'Heading 2',
    heading3: 'Heading 3',
  },
  actions: {
    bold: 'Bold',
    italic: 'Italic',
    strike: 'Strikethrough',
    code: 'Inline code',
    bulletList: 'Bulleted list',
    orderedList: 'Numbered list',
    taskList: 'Checklist',
    blockquote: 'Quote',
    codeBlock: 'Code block',
    table: 'Table',
    link: 'Link',
    image: 'Image',
    file: 'File',
  },
  blocksTitle: 'Blocks',
  blocks: {
    heading1: 'Heading 1',
    heading2: 'Heading 2',
    heading3: 'Heading 3',
    bulletList: 'List',
    orderedList: 'Numbered list',
    taskList: 'Checklist',
    table: 'Table',
    codeBlock: 'Code',
    blockquote: 'Quote',
    horizontalRule: 'Divider',
    image: 'Image',
    file: 'File',
  },
  blocksEmpty: 'No such block',
  link: 'Link',
  linkAddress: 'Address',
  linkApply: 'Apply',
  linkRemove: 'Remove link',
  linkErrorScheme: 'The address must start with http:// or https://',
  linkErrorLength: 'The address is longer than 2048 characters',
  linkErrorInvisible: 'The address contains a space or an invisible character',
  hintLead: 'Faster from the keyboard:',
  hintHeading: 'heading',
  hintList: 'list',
  hintOrdered: 'numbered',
  hintChecklist: 'checklist',
  hintCode: 'code',
  hintQuote: 'quote',
  hintHide: 'Hide',
  imageUploading: 'Uploading the image',
  imageCancel: 'Cancel',
  imageFailed: 'Did not upload',
  imageRetry: 'Retry',
  tableMenu: 'Cell actions',
  table: 'Table',
  tableRowBefore: 'Row above',
  tableRowAfter: 'Row below',
  tableRowDelete: 'Delete row',
  tableColumnBefore: 'Column left',
  tableColumnAfter: 'Column right',
  tableColumnDelete: 'Delete column',
  tableLocked: 'The table can be changed on a computer',
  close: 'Close',
  expand: 'Expand',
  collapse: 'Collapse',
};

/** Подписи потребителя поверх умолчаний; группы — по пунктам. */
export const mergeRichTextLabels = (input: RichTextLabelsInput = {}): RichTextLabels => ({
  ...RICH_TEXT_DEFAULT_LABELS,
  ...input,
  textStyles: { ...RICH_TEXT_DEFAULT_LABELS.textStyles, ...input.textStyles },
  actions: { ...RICH_TEXT_DEFAULT_LABELS.actions, ...input.actions },
  blocks: { ...RICH_TEXT_DEFAULT_LABELS.blocks, ...input.blocks },
});

/**
 * Колбэки потребителя для NodeView: узлы рисуются порталами внутри
 * `EditorContent`, и контекст до них доходит. Кит в API не ходит — имена,
 * сводки задач и адреса картинок приходят отсюда.
 */
export interface RichTextContextValue
  extends Pick<
    RichTextEditorProps,
    | 'resolvePerson'
    | 'resolveDepartment'
    | 'onOpenDepartment'
    | 'resolveTask'
    | 'resolvePage'
    | 'resolveMessage'
    | 'resolveImage'
    | 'onOpenImage'
    | 'onOpenPerson'
    | 'linksWhileEditing'
  > {
  labels: RichTextLabels;
  /** 375: картинки и таблицы только для просмотра (WK-12.10). */
  compact?: boolean;
  /**
   * Идёт правка. Узлам — отсюда, а не из `editor.isEditable`: смену режима
   * редактор делает `setEditable` без события, и узел её не увидел бы.
   */
  editable?: boolean;
}

export const RichTextContext = createContext<RichTextContextValue>({
  labels: RICH_TEXT_DEFAULT_LABELS,
});

export const useRichTextContext = (): RichTextContextValue => useContext(RichTextContext);
