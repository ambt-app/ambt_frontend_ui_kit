/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const unreadDividerClassNames = {
  root: 'ambt-unread-divider',
  line: 'ambt-unread-divider__line',
  label: 'ambt-unread-divider__label',
} as const;
