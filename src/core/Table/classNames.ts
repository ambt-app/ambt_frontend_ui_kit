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
  /** Строка-шапка группы (ADR-086, NF-25): одна ячейка на всю ширину. */
  groupRow: 'ambt-table__group-row',
  groupCell: 'ambt-table__group-cell',
  /** Не первая группа: зазор 12 над шапкой. */
  groupCellSpaced: 'ambt-table__group-cell--spaced',
  /** Строка «Показать ещё в группе (N)»: ячейка на всю ширину, по центру, линия снизу. */
  groupMoreRow: 'ambt-table__group-more-row',
  groupMoreCell: 'ambt-table__group-more-cell',
  /** Полоса шапки: 40, --s2, линия снизу; внутри — `GroupToggle`. */
  groupBar: 'ambt-table__group-bar',
  empty: 'ambt-table__empty',
  emptyIcon: 'ambt-table__empty-icon',
  emptyTitle: 'ambt-table__empty-title',
  emptyDescription: 'ambt-table__empty-description',
} as const;
