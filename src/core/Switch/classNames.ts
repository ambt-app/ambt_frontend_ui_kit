/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const switchClassNames = {
  root: 'ambt-switch',
  checked: 'ambt-switch--checked',
  disabled: 'ambt-switch--disabled',
  input: 'ambt-switch__input',
  track: 'ambt-switch__track',
  thumb: 'ambt-switch__thumb',
  label: 'ambt-switch__label',
} as const;
