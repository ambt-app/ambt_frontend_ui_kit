/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const fieldButtonClassNames = {
  root: 'ambt-field-button',
  normal: 'ambt-field-button--normal',
  muted: 'ambt-field-button--muted',
  danger: 'ambt-field-button--danger',
  warning: 'ambt-field-button--warning',
  mono: 'ambt-field-button--mono',
  expanded: 'ambt-field-button--expanded',
  readOnly: 'ambt-field-button--readonly',
  label: 'ambt-field-button__label',
  row: 'ambt-field-button__row',
  value: 'ambt-field-button__value',
  caret: 'ambt-field-button__caret',
} as const;
