/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const spinnerClassNames = {
  root: 'ambt-spinner',
  label: 'ambt-spinner__label',
  size12: 'ambt-spinner--12',
  size14: 'ambt-spinner--14',
  default: 'ambt-spinner--default',
  onColor: 'ambt-spinner--on-color',
} as const;
