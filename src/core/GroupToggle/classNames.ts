/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const groupToggleClassNames = {
  root: 'ambt-group-toggle',
  /** В строке-шапке таблицы: 32, без подложки, 13 / 600. */
  table: 'ambt-group-toggle--table',
  /** Над карточками (< 768): во всю ширину, 44, --s2 в рамке, 14 / 600. */
  card: 'ambt-group-toggle--card',
  collapsed: 'ambt-group-toggle--collapsed',
  chevron: 'ambt-group-toggle__chevron',
  leading: 'ambt-group-toggle__leading',
  /** Точка категории колонки 8: «К выполнению» --sub, «В работе» --accent, «Готово» --ok. */
  dot: 'ambt-group-toggle__dot',
  dotTodo: 'ambt-group-toggle__dot--todo',
  dotProgress: 'ambt-group-toggle__dot--progress',
  dotDone: 'ambt-group-toggle__dot--done',
  label: 'ambt-group-toggle__label',
  /** Пометка «вы»: моно 10.5, пунктирная рамка. */
  tag: 'ambt-group-toggle__tag',
  count: 'ambt-group-toggle__count',
  /** «Показать ещё в группе (N)»: моно-капс 11 --sub, 32 и поля 0 12. */
  more: 'ambt-group-more',
  /** Над карточками: цель 44. */
  moreCard: 'ambt-group-more--card',
} as const;
