/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const radioClassNames = {
  root: 'ambt-radio',
  checked: 'ambt-radio--checked',
  disabled: 'ambt-radio--disabled',
  input: 'ambt-radio__input',
  control: 'ambt-radio__control',
  dot: 'ambt-radio__dot',
  label: 'ambt-radio__label',
} as const;
