/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const searchFieldClassNames = {
  root: 'ambt-search-field',
  /** Компактное поле строки быстрого поиска (CH-13): 32 вместо 36. */
  sm: 'ambt-search-field--sm',
  disabled: 'ambt-search-field--disabled',
  icon: 'ambt-search-field__icon',
  control: 'ambt-search-field__control',
  clear: 'ambt-search-field__clear',
} as const;
