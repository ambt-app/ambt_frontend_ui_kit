/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const progressBarClassNames = {
  root: 'ambt-progress-bar',
  size8: 'ambt-progress-bar--8',
  fill: 'ambt-progress-bar__fill',
  fillWarn: 'ambt-progress-bar__fill--warn',
  fillErr: 'ambt-progress-bar__fill--err',
} as const;
