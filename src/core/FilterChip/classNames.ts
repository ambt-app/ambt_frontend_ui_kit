/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const filterChipClassNames = {
  root: 'ambt-filter-chip',
  /** Фильтр включён: заливка `--ink`. */
  on: 'ambt-filter-chip--on',
  disabled: 'ambt-filter-chip--disabled',
  /** Справа есть ✕ — у кнопки-тела нет правого поля, его даёт ✕. */
  dismissible: 'ambt-filter-chip--dismissible',
  main: 'ambt-filter-chip__main',
  label: 'ambt-filter-chip__label',
  caret: 'ambt-filter-chip__caret',
  dismiss: 'ambt-filter-chip__dismiss',
} as const;
