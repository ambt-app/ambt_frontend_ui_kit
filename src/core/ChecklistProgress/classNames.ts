/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const checklistProgressClassNames = {
  root: 'ambt-checklist-progress',
  bar: 'ambt-checklist-progress--bar',
  complete: 'ambt-checklist-progress--complete',
  icon: 'ambt-checklist-progress__icon',
  text: 'ambt-checklist-progress__text',
  track: 'ambt-checklist-progress__track',
  fill: 'ambt-checklist-progress__fill',
} as const;
