/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const cellButtonClassNames = {
  root: 'ambt-cell-button',
  /** Пикер открыт: подложка --s2, рамка --accT, шеврон виден. */
  open: 'ambt-cell-button--open',
  /** Сохраняется: значение 0.7, вместо шеврона — индикатор. */
  saving: 'ambt-cell-button--saving',
  icon: 'ambt-cell-button__icon',
  value: 'ambt-cell-button__value',
  /** Только значок (приоритет): место значения заполняет распорка. */
  fill: 'ambt-cell-button__fill',
  chevron: 'ambt-cell-button__chevron',
  spinner: 'ambt-cell-button__spinner',
} as const;
