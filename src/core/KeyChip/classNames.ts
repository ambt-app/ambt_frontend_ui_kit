/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const keyChipClassNames = {
  root: 'ambt-key-chip',
  bordered: 'ambt-key-chip--bordered',
  plain: 'ambt-key-chip--plain',
  size125: 'ambt-key-chip--125',
  size115: 'ambt-key-chip--115',
  size11: 'ambt-key-chip--11',
} as const;
