/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const progressClassNames = {
  root: 'ambt-progress',
  segment: 'ambt-progress__segment',
  segmentDone: 'ambt-progress__segment--done',
  segmentInProgress: 'ambt-progress__segment--in-progress',
  segmentTodo: 'ambt-progress__segment--todo',
} as const;
