/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const tooltipClassNames = {
  root: 'ambt-tooltip',
  panel: 'ambt-tooltip__panel',
} as const;
