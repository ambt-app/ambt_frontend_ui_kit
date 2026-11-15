/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const selectButtonClassNames = {
  root: 'ambt-select-button',
  small: 'ambt-select-button--small',
  /** Значение не по умолчанию — рамка `--accT`, как у применённого фильтра. */
  active: 'ambt-select-button--active',
  expanded: 'ambt-select-button--expanded',
  prefix: 'ambt-select-button__prefix',
  value: 'ambt-select-button__value',
  caret: 'ambt-select-button__caret',
} as const;
