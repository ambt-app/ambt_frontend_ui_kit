/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const clickableCardClassNames = {
  root: 'ambt-clickable-card',
  content: 'ambt-clickable-card__content',
  icon: 'ambt-clickable-card__icon',
  label: 'ambt-clickable-card__label',
} as const;
