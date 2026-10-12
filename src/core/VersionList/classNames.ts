/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const versionListClassNames = {
  root: 'ambt-version-list',
  list: 'ambt-version-list__list',
  item: 'ambt-version-list__item',
  row: 'ambt-version-row',
  rowSelected: 'ambt-version-row--selected',
  head: 'ambt-version-row__head',
  title: 'ambt-version-row__title',
  meta: 'ambt-version-row__meta',
  author: 'ambt-version-row__author',
  skeleton: 'ambt-version-list__skeleton',
  skeletonTitle: 'ambt-version-list__skeleton-title',
  skeletonMeta: 'ambt-version-list__skeleton-meta',
  error: 'ambt-version-list__error',
  errorTitle: 'ambt-version-list__error-title',
  errorText: 'ambt-version-list__error-text',
  status: 'ambt-version-list__status',
} as const;
