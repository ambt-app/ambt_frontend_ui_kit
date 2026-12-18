import { hasRichTextLinkInvisible, isRichTextLinkHref, RICH_TEXT_LINK_MAX } from './schema';

/**
 * Панель K-23 и меню «/» K-24 (ADR-067, решение 7; WK-12, WK-13). Состав и
 * поиск — здесь, без TipTap: команды по ключам выполняет редактор `./editor`.
 */

/** Стиль текста в панели: абзац или заголовок 1–3. */
export type RichTextTextStyle = 'paragraph' | 'heading1' | 'heading2' | 'heading3';

export const RICH_TEXT_TEXT_STYLES = [
  'paragraph',
  'heading1',
  'heading2',
  'heading3',
] as const satisfies readonly RichTextTextStyle[];

/** Кнопка панели: метка, список, блок или вставка. */
export type RichTextToolbarAction =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'bulletList'
  | 'orderedList'
  | 'taskList'
  | 'blockquote'
  | 'codeBlock'
  | 'table'
  | 'link'
  | 'image'
  | 'file';

/** Группы панели через разделитель (WikiToolbar :25–26). */
export const RICH_TEXT_TOOLBAR_GROUPS = [
  ['bold', 'italic', 'strike', 'code'],
  ['bulletList', 'orderedList', 'taskList'],
  ['blockquote', 'codeBlock', 'table'],
  ['link', 'image', 'file'],
] as const satisfies readonly (readonly RichTextToolbarAction[])[];

/** 375 — сокращённая панель над клавиатурой: жирный, курсив, списки, ссылка. */
export const RICH_TEXT_TOOLBAR_GROUPS_COMPACT = [
  ['bold', 'italic'],
  ['bulletList', 'orderedList', 'taskList'],
  ['link'],
] as const satisfies readonly (readonly RichTextToolbarAction[])[];

/**
 * Панель профиля `chat` (K-64, CH-4.10.6; `WikiToolbar chat="1"`): Ж, К, З, код | ссылка |
 * цитата, списки. Без стиля текста, чек-листа, таблицы, картинки и файла.
 */
export const RICH_TEXT_TOOLBAR_GROUPS_CHAT = [
  ['bold', 'italic', 'strike', 'code'],
  ['link'],
  ['blockquote', 'bulletList', 'orderedList'],
] as const satisfies readonly (readonly RichTextToolbarAction[])[];

/**
 * 375: нумерованного списка нет — он шорткатом «1.», иначе кнопки ушли бы за край (CH-4.10.9).
 * Группы остаются: разделители снимает сама панель, когда в конце стоит «?» (CH-4.10.20).
 */
export const RICH_TEXT_TOOLBAR_GROUPS_CHAT_COMPACT = [
  ['bold', 'italic', 'strike', 'code'],
  ['link'],
  ['blockquote', 'bulletList'],
] as const satisfies readonly (readonly RichTextToolbarAction[])[];

/** Блок меню «/» (WikiEditBits :72): двенадцать блоков, сокращение справа. */
export type RichTextSlashBlock =
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'bulletList'
  | 'orderedList'
  | 'taskList'
  | 'table'
  | 'codeBlock'
  | 'blockquote'
  | 'horizontalRule'
  | 'image'
  | 'file';

export interface RichTextSlashBlockSpec {
  id: RichTextSlashBlock;
  /** Сокращение Markdown справа; у таблицы, разделителя, картинки и файла — нет. */
  shortcut: string | null;
  /**
   * Блок простого текста — есть в меню «/» на 375: заголовки и три списка
   * (WK-13.4, WikiScreen `kbSlashItems`; AMBT-107). Признак — только про состав
   * меню: код, цитату и разделитель на 375 не вставляют из «/», но уже
   * вставленные правятся как обычно. Таблицы и вложения на 375 — только
   * просмотр (ADR-067, решение владельца 09.10), это держит `tableLock`, а не он.
   */
  plain: boolean;
}

export const RICH_TEXT_SLASH_BLOCKS: readonly RichTextSlashBlockSpec[] = [
  { id: 'heading1', shortcut: '#', plain: true },
  { id: 'heading2', shortcut: '##', plain: true },
  { id: 'heading3', shortcut: '###', plain: true },
  { id: 'bulletList', shortcut: '-', plain: true },
  { id: 'orderedList', shortcut: '1.', plain: true },
  { id: 'taskList', shortcut: '[]', plain: true },
  { id: 'table', shortcut: null, plain: false },
  { id: 'codeBlock', shortcut: '```', plain: false },
  { id: 'blockquote', shortcut: '>', plain: false },
  { id: 'horizontalRule', shortcut: null, plain: false },
  { id: 'image', shortcut: null, plain: false },
  { id: 'file', shortcut: null, plain: false },
];

/**
 * Блоки по набранному после «/»: подстрока названия без учёта регистра и «ё».
 * На 375 (`compact`) — только блоки простого текста; без картинки и файла,
 * если вставлять их некуда (у потребителя нет загрузки).
 */
export const filterRichTextSlashBlocks = ({
  query,
  labels,
  compact = false,
  available = () => true,
}: {
  query: string;
  labels: Readonly<Record<RichTextSlashBlock, string>>;
  compact?: boolean;
  available?: (id: RichTextSlashBlock) => boolean;
}): RichTextSlashBlockSpec[] => {
  const fold = (value: string): string => value.toLocaleLowerCase('ru').replaceAll('ё', 'е');
  const needle = fold(query.trim());
  return RICH_TEXT_SLASH_BLOCKS.filter(
    (block) =>
      (!compact || block.plain) &&
      available(block.id) &&
      (needle === '' || fold(labels[block.id]).includes(needle)),
  );
};

/** Активный пункт после стрелки: по кругу; пустой список — `-1`. */
export const nextRichTextSlashIndex = (
  count: number,
  active: number,
  key: 'ArrowDown' | 'ArrowUp',
): number => {
  if (count === 0) {
    return -1;
  }
  if (key === 'ArrowDown') {
    return active < 0 ? 0 : (active + 1) % count;
  }
  return active <= 0 ? count - 1 : active - 1;
};

/**
 * Что не так с адресом ссылки (WK-12.19): пусто или начало схемы —
 * «Применить» погашена молча, без http(s), длиннее 2048 или с пробелом и
 * невидимым символом в адресе (AMBT-460) — с текстом под полем. `null` —
 * можно применять.
 */
export type RichTextLinkError = 'empty' | 'scheme' | 'length' | 'invisible';

export const resolveRichTextLinkError = (value: string): RichTextLinkError | null => {
  const href = value.trim();
  // Пока набирается начало адреса («htt», «https:/»), это ещё не ошибка.
  if (href === '' || 'https://'.startsWith(href) || 'http://'.startsWith(href)) {
    return 'empty';
  }
  if (href.length > RICH_TEXT_LINK_MAX) {
    return 'length';
  }
  if (/^https?:\/\//.test(href) && hasRichTextLinkInvisible(href)) {
    return 'invisible';
  }
  return isRichTextLinkHref(href) ? null : 'scheme';
};
