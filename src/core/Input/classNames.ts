/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const inputClassNames = {
  root: 'ambt-input',
  underline: 'ambt-input--underline',
  code: 'ambt-input--code',
  error: 'ambt-input--error',
  disabled: 'ambt-input--disabled',
  // Маркерный: в новом языке фокус не меняет толщину рамки, паддинги-компенсации
  // под глаз больше не нужны — глаз обычный flex-элемент поля.
  password: 'ambt-input--password',
  label: 'ambt-input__label',
  field: 'ambt-input__field',
  control: 'ambt-input__control',
  toggle: 'ambt-input__toggle',
  toggleVisible: 'ambt-input__toggle--visible',
  errorMessage: 'ambt-input__error',
  hint: 'ambt-input__hint',
} as const;
