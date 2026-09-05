/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 *
 * Здесь только отдельные имена. Складывает их в готовые строки `logic.ts`:
 * адаптеры получают классы уже собранными и не повторяют композицию каждый у себя.
 */
export const skeletonClassNames = {
  root: 'ambt-skeleton',
  boardTile: 'ambt-skeleton--board-tile',
  kanbanCard: 'ambt-skeleton--kanban-card',
  tableRow: 'ambt-skeleton--table-row',
  top: 'ambt-skeleton__top',
  row: 'ambt-skeleton__row',
  spacer: 'ambt-skeleton__spacer',
  block: 'ambt-skeleton__block',
  /* Радиусы, отличные от базового: чипы-заглушки и круглый аватар. */
  blockPill: 'ambt-skeleton__block--pill',
  blockCircle: 'ambt-skeleton__block--circle',
  /* Размеры заглушек — по одному классу на место в макете. */
  blockTitle: 'ambt-skeleton__block--title',
  blockPrefix: 'ambt-skeleton__block--prefix',
  blockMeta: 'ambt-skeleton__block--meta',
  blockDate: 'ambt-skeleton__block--date',
  blockKey: 'ambt-skeleton__block--key',
  blockLine: 'ambt-skeleton__block--line',
  blockLineShort: 'ambt-skeleton__block--line-short',
  blockAssigneeAvatar: 'ambt-skeleton__block--assignee-avatar',
  blockAssignee: 'ambt-skeleton__block--assignee',
  blockAvatar: 'ambt-skeleton__block--avatar',
  blockName: 'ambt-skeleton__block--name',
  blockRole: 'ambt-skeleton__block--role',
  blockJoined: 'ambt-skeleton__block--joined',
} as const;
