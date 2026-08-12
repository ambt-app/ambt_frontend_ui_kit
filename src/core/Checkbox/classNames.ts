/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const checkboxClassNames = {
  root: 'ambt-checkbox',
  checked: 'ambt-checkbox--checked',
  disabled: 'ambt-checkbox--disabled',
  control: 'ambt-checkbox__control',
  icon: 'ambt-checkbox__icon',
  label: 'ambt-checkbox__label',
} as const;
