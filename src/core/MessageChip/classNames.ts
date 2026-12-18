/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const messageChipClassNames = {
  root: 'ambt-message-chip',
  /** Пунктир и --sub: удалено, недоступно, нет гранта. */
  off: 'ambt-message-chip--off',
  icon: 'ambt-message-chip__icon',
  author: 'ambt-message-chip__author',
  text: 'ambt-message-chip__text',
  note: 'ambt-message-chip__note',
} as const;
