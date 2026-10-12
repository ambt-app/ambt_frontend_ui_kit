/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const breadcrumbsClassNames = {
  root: 'ambt-breadcrumbs',
  list: 'ambt-breadcrumbs__list',
  item: 'ambt-breadcrumbs__item',
  link: 'ambt-breadcrumbs__link',
  current: 'ambt-breadcrumbs__current',
  more: 'ambt-breadcrumbs__more',
  moreOpen: 'ambt-breadcrumbs__more--open',
  separator: 'ambt-breadcrumbs__separator',
} as const;
