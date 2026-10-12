/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const treeClassNames = {
  root: 'ambt-tree',
  lg: 'ambt-tree--lg',
  addAlways: 'ambt-tree--add-always',
  tree: 'ambt-tree__tree',
  row: 'ambt-tree__row',
  rowSelected: 'ambt-tree__row--selected',
  rowDisabled: 'ambt-tree__row--disabled',
  toggleCell: 'ambt-tree__toggle-cell',
  toggle: 'ambt-tree__toggle',
  toggleOpen: 'ambt-tree__toggle--open',
  label: 'ambt-tree__label',
  title: 'ambt-tree__title',
  note: 'ambt-tree__note',
  add: 'ambt-tree__add',
  skeleton: 'ambt-tree__skeleton',
  skeletonRow: 'ambt-tree__skeleton-row',
  skeletonCell: 'ambt-tree__skeleton-cell',
  skeletonLine: 'ambt-tree__skeleton-line',
  error: 'ambt-tree__error',
  errorTitle: 'ambt-tree__error-title',
  errorText: 'ambt-tree__error-text',
  status: 'ambt-tree__status',
  footer: 'ambt-tree__footer',
  addRoot: 'ambt-tree__add-root',
} as const;
