import { describe, expect, it } from 'vitest';
import {
  filterRichTextSlashBlocks,
  nextRichTextSlashIndex,
  RICH_TEXT_SLASH_BLOCKS,
  RICH_TEXT_TOOLBAR_GROUPS_CHAT,
  RICH_TEXT_TOOLBAR_GROUPS_CHAT_COMPACT,
  resolveRichTextLinkError,
} from '../blocks';

const LABELS = {
  heading1: 'Заголовок 1',
  heading2: 'Заголовок 2',
  heading3: 'Заголовок 3',
  bulletList: 'Список',
  orderedList: 'Нумерованный список',
  taskList: 'Чек-лист',
  table: 'Таблица',
  codeBlock: 'Код',
  blockquote: 'Цитата',
  horizontalRule: 'Разделитель',
  image: 'Картинка',
  file: 'Файл',
} as const;

const ids = (list: { id: string }[]): string[] => list.map((block) => block.id);

describe('rich text blocks (core)', () => {
  it('lists the twelve blocks of WK-13 with their shortcuts', () => {
    expect(RICH_TEXT_SLASH_BLOCKS).toHaveLength(12);
    expect(
      RICH_TEXT_SLASH_BLOCKS.filter((block) => block.shortcut).map((block) => block.shortcut),
    ).toEqual(['#', '##', '###', '-', '1.', '[]', '```', '>']);
  });

  it('searches by name, ignoring case and «ё»', () => {
    expect(ids(filterRichTextSlashBlocks({ query: 'ЗАГ', labels: LABELS }))).toEqual([
      'heading1',
      'heading2',
      'heading3',
    ]);
    expect(ids(filterRichTextSlashBlocks({ query: 'список', labels: LABELS }))).toEqual([
      'bulletList',
      'orderedList',
    ]);
    expect(
      ids(filterRichTextSlashBlocks({ query: 'шёлк', labels: { ...LABELS, file: 'Шелк' } })),
    ).toEqual(['file']);
    expect(filterRichTextSlashBlocks({ query: 'видео', labels: LABELS })).toEqual([]);
    expect(filterRichTextSlashBlocks({ query: '  ', labels: LABELS })).toHaveLength(12);
  });

  // WK-13.4 (AMBT-107): на 375 — заголовки и три списка, без кода, цитаты и разделителя.
  it('keeps only plain text blocks at 375 and drops what cannot be inserted', () => {
    expect(ids(filterRichTextSlashBlocks({ query: '', labels: LABELS, compact: true }))).toEqual([
      'heading1',
      'heading2',
      'heading3',
      'bulletList',
      'orderedList',
      'taskList',
    ]);
    expect(
      ids(
        filterRichTextSlashBlocks({
          query: '',
          labels: LABELS,
          available: (id) => id !== 'image' && id !== 'file',
        }),
      ),
    ).not.toContain('image');
  });

  it('moves the active block round the list', () => {
    expect(nextRichTextSlashIndex(3, -1, 'ArrowDown')).toBe(0);
    expect(nextRichTextSlashIndex(3, 2, 'ArrowDown')).toBe(0);
    expect(nextRichTextSlashIndex(3, 0, 'ArrowUp')).toBe(2);
    expect(nextRichTextSlashIndex(3, 2, 'ArrowUp')).toBe(1);
    expect(nextRichTextSlashIndex(0, 0, 'ArrowDown')).toBe(-1);
  });

  it('accepts only http(s) links and says why not (WK-12.19)', () => {
    expect(resolveRichTextLinkError('')).toBe('empty');
    expect(resolveRichTextLinkError('htt')).toBe('empty');
    expect(resolveRichTextLinkError('https://')).toBe('empty');
    expect(resolveRichTextLinkError('docs.taiga.team')).toBe('scheme');
    expect(resolveRichTextLinkError('ftp://x.dev')).toBe('scheme');
    expect(resolveRichTextLinkError('https://x.dev/a b')).toBe('invisible');
    expect(resolveRichTextLinkError('https://example.com/\u202Egpj.exe')).toBe('invisible');
    expect(resolveRichTextLinkError('https://example.com/a\u00A0b')).toBe('invisible');
    expect(resolveRichTextLinkError(`https://x.dev/${'a'.repeat(2048)}`)).toBe('length');
    expect(resolveRichTextLinkError(' https://docs.taiga.team/gateway ')).toBeNull();
  });
});

// K-64, `WikiToolbar chat="1"`: Ж, К, З, код | ссылка | цитата, списки; на 375 без нумерованного.
describe('chat toolbar groups', () => {
  it('has no text style, checklist, table, image or file', () => {
    const all = [
      ...RICH_TEXT_TOOLBAR_GROUPS_CHAT.flat(),
      ...RICH_TEXT_TOOLBAR_GROUPS_CHAT_COMPACT.flat(),
    ];

    for (const absent of ['taskList', 'table', 'image', 'file', 'codeBlock']) {
      expect(all).not.toContain(absent);
    }
    expect(RICH_TEXT_TOOLBAR_GROUPS_CHAT).toEqual([
      ['bold', 'italic', 'strike', 'code'],
      ['link'],
      ['blockquote', 'bulletList', 'orderedList'],
    ]);
  });

  it('drops the ordered list on 375 and keeps everything else', () => {
    expect(RICH_TEXT_TOOLBAR_GROUPS_CHAT_COMPACT.flat()).toEqual(
      RICH_TEXT_TOOLBAR_GROUPS_CHAT.flat().filter((action) => action !== 'orderedList'),
    );
  });
});
