/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const wikiPageChipClassNames = {
  root: 'ambt-wiki-page-chip',
  denied: 'ambt-wiki-page-chip--denied',
  deleted: 'ambt-wiki-page-chip--deleted',
  icon: 'ambt-wiki-page-chip__icon',
  title: 'ambt-wiki-page-chip__title',
  space: 'ambt-wiki-page-chip__space',
  state: 'ambt-wiki-page-chip__state',
} as const;
