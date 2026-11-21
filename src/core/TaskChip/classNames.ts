/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const taskChipClassNames = {
  root: 'ambt-task-chip',
  /** Компактный размер (K-15): чип в отрывке строки уведомления. */
  compact: 'ambt-task-chip--compact',
  archived: 'ambt-task-chip--archived',
  noAccess: 'ambt-task-chip--no-access',
  deleted: 'ambt-task-chip--deleted',
  type: 'ambt-task-chip__type',
  typeEpic: 'ambt-task-chip__type--epic',
  typeStory: 'ambt-task-chip__type--story',
  typeTask: 'ambt-task-chip__type--task',
  typeBug: 'ambt-task-chip__type--bug',
  typeSubtask: 'ambt-task-chip__type--subtask',
  key: 'ambt-task-chip__key',
  title: 'ambt-task-chip__title',
  status: 'ambt-task-chip__status',
  dot: 'ambt-task-chip__dot',
  dotTodo: 'ambt-task-chip__dot--todo',
  dotProgress: 'ambt-task-chip__dot--progress',
  dotDone: 'ambt-task-chip__dot--done',
  state: 'ambt-task-chip__state',
  lock: 'ambt-task-chip__lock',
} as const;
