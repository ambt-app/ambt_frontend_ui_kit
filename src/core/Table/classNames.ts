/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const tableClassNames = {
  root: 'ambt-table',
  scroll: 'ambt-table__scroll',
  table: 'ambt-table__table',
  header: 'ambt-table__header',
  body: 'ambt-table__body',
  row: 'ambt-table__row',
  rowInteractive: 'ambt-table__row--interactive',
  head: 'ambt-table__head',
  sort: 'ambt-table__sort',
  sortActive: 'ambt-table__sort--active',
  sortLabel: 'ambt-table__sort-label',
  sortIcon: 'ambt-table__sort-icon',
  sortHint: 'ambt-table__sort-hint',
  cell: 'ambt-table__cell',
  empty: 'ambt-table__empty',
  emptyIcon: 'ambt-table__empty-icon',
  emptyTitle: 'ambt-table__empty-title',
  emptyDescription: 'ambt-table__empty-description',
} as const;
