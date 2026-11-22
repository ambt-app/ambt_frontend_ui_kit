/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const priorityIconClassNames = {
  root: 'ambt-priority-icon',
  highest: 'ambt-priority-icon--highest',
  high: 'ambt-priority-icon--high',
  medium: 'ambt-priority-icon--medium',
  low: 'ambt-priority-icon--low',
  lowest: 'ambt-priority-icon--lowest',
  size12: 'ambt-priority-icon--12',
  size15: 'ambt-priority-icon--15',
  size16: 'ambt-priority-icon--16',
} as const;
