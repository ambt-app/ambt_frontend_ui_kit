/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const badgeClassNames = {
  root: 'ambt-badge',
  brand: 'ambt-badge--brand',
  success: 'ambt-badge--success',
  error: 'ambt-badge--error',
  warning: 'ambt-badge--warning',
  info: 'ambt-badge--info',
  neutral: 'ambt-badge--neutral',
} as const;
