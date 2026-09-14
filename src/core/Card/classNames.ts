/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const cardClassNames = {
  root: 'ambt-card',
  interactive: 'ambt-card--interactive',
  compact: 'ambt-card--compact',
  actionsOnHover: 'ambt-card--actions-on-hover',
  header: 'ambt-card__header',
  title: 'ambt-card__title',
  actions: 'ambt-card__actions',
  content: 'ambt-card__content',
} as const;
