/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const commentReactionsClassNames = {
  /** Ряд чипов под текстом комментария (NF-22). */
  root: 'ambt-comment-reactions',
  /** Чип «эмодзи · число»: высота 28, на < 768 — 32. */
  chip: 'ambt-comment-reactions__chip',
  /** Своя реакция: подложка 14 % --accent, рамка и число --accT. */
  chipPressed: 'ambt-comment-reactions__chip--pressed',
  /** Задача в архиве: без акцента, эмодзи приглушён до .55. */
  chipDisabled: 'ambt-comment-reactions__chip--disabled',
  emoji: 'ambt-comment-reactions__emoji',
  count: 'ambt-comment-reactions__count',
  /** «Добавить реакцию» в конце ряда: круглая 28 в рамке. */
  add: 'ambt-comment-reactions__add',
  /** «Добавить реакцию» без ряда (реакций нет) — значок без рамки в строке действий. */
  addBare: 'ambt-comment-reactions__add--bare',
  /** Панель меню у кнопки: 18 клеток 30 сеткой 6×3. */
  picker: 'ambt-comment-reactions__picker',
  /** Лист меню на узкой ширине: клетки 44, «+12», «кто» под каждой. */
  pickerSheet: 'ambt-comment-reactions__picker--sheet',
  grid: 'ambt-comment-reactions__grid',
  cell: 'ambt-comment-reactions__cell',
  /** Свёрнутый лист: первый ряд и «+12», семь колонок. */
  gridCollapsed: 'ambt-comment-reactions__grid--collapsed',
  /** «+12» в свёрнутом листе. */
  cellMore: 'ambt-comment-reactions__cell--more',
  /** «Кто» под каждой стоящей реакцией в листе. */
  who: 'ambt-comment-reactions__who',
  whoOnly: 'ambt-comment-reactions__who--only',
  whoGroup: 'ambt-comment-reactions__who-group',
  whoHead: 'ambt-comment-reactions__who-head',
  whoEmoji: 'ambt-comment-reactions__who-emoji',
  whoLabel: 'ambt-comment-reactions__who-label',
  whoCount: 'ambt-comment-reactions__who-count',
  whoNames: 'ambt-comment-reactions__who-names',
} as const;
