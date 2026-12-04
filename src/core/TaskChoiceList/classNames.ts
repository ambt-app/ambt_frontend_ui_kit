/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const taskChoiceListClassNames = {
  root: 'ambt-task-choice-list',
  /** Лист снизу (≤ 767): строки 44, кольцо 20, без колонки, высота под 3 строки. */
  sheet: 'ambt-task-choice-list--sheet',
  head: 'ambt-task-choice-list__head',
  label: 'ambt-task-choice-list__label',
  hint: 'ambt-task-choice-list__hint',
  /** Подсказка при пустой выдаче: место держит, не видна. */
  hintHidden: 'ambt-task-choice-list__hint--hidden',
  /** Область под заголовком: держит высоту 5 строк (на листе — 3). */
  body: 'ambt-task-choice-list__body',
  /** «Похожих нет»: строка высотой в строку списка с линией сверху. */
  empty: 'ambt-task-choice-list__empty',
  /** `role="radiogroup"`: столбец строк. */
  list: 'ambt-task-choice-list__list',
  row: 'ambt-task-choice-list__row',
  /** Выбранная строка: подложка --s2, кольцо --accT внутрь, название 500. */
  rowChecked: 'ambt-task-choice-list__row--checked',
  radio: 'ambt-task-choice-list__radio',
  key: 'ambt-task-choice-list__key',
  title: 'ambt-task-choice-list__title',
  column: 'ambt-task-choice-list__column',
  done: 'ambt-task-choice-list__done',
} as const;
