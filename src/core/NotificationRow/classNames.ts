/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const notificationRowClassNames = {
  root: 'ambt-notification-row',
  /** Не прочитано: первая строка 500 и точка --accent. */
  unread: 'ambt-notification-row--unread',
  /** Плашка «Системы» и незнакомого продукта: --s2, рамка --line, значок 18. */
  system: 'ambt-notification-row__system',
  /** Задача недоступна (NF-31.9): замок 16 --sub в пунктирном квадрате 32, первая строка --sub. */
  masked: 'ambt-notification-row--masked',
  lock: 'ambt-notification-row__lock',
  body: 'ambt-notification-row__body',
  title: 'ambt-notification-row__title',
  task: 'ambt-notification-row__task',
  type: 'ambt-notification-row__type',
  typeEpic: 'ambt-notification-row__type--epic',
  typeStory: 'ambt-notification-row__type--story',
  typeTask: 'ambt-notification-row__type--task',
  typeBug: 'ambt-notification-row__type--bug',
  typeSubtask: 'ambt-notification-row__type--subtask',
  key: 'ambt-notification-row__key',
  taskTitle: 'ambt-notification-row__task-title',
  quote: 'ambt-notification-row__quote',
  /** Отрывок с чипами (K-15): межстрочный 1.6 вместо 1.45 — чипу 20 нужен воздух. */
  quoteRich: 'ambt-notification-row__quote--rich',
  meta: 'ambt-notification-row__meta',
  when: 'ambt-notification-row__when',
  product: 'ambt-notification-row__product',
  time: 'ambt-notification-row__time',
  dot: 'ambt-notification-row__dot',
  /**
   * Скрытая точка между частями доступного имени (NF-11: «кто · что. Задача
   * DEV-14 · название. отрывок. время. Не прочитано»): строки — соседние узлы,
   * и без паузы скринридер читал бы их одной фразой.
   */
  pause: 'ambt-notification-row__pause',
} as const;
