/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const entityDrawerStateClassNames = {
  root: 'ambt-entity-state',
  top: 'ambt-entity-state__top',
  close: 'ambt-entity-state__close',
  body: 'ambt-entity-state__body',
  icon: 'ambt-entity-state__icon',
  title: 'ambt-entity-state__title',
  text: 'ambt-entity-state__text',
  actions: 'ambt-entity-state__actions',
} as const;
