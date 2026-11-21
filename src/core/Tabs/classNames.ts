/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const tabsClassNames = {
  root: 'ambt-tabs',
  underline: 'ambt-tabs--underline',
  segmented: 'ambt-tabs--segmented',
  segmentedPlain: 'ambt-tabs--segmented-plain',
  scrollable: 'ambt-tabs--scrollable',
  tab: 'ambt-tabs__tab',
  tabActive: 'ambt-tabs__tab--active',
  tabDisabled: 'ambt-tabs__tab--disabled',
  label: 'ambt-tabs__label',
  count: 'ambt-tabs__count',
  dot: 'ambt-tabs__dot',
  dotNeutral: 'ambt-tabs__dot--neutral',
  dotAccent: 'ambt-tabs__dot--accent',
  dotOk: 'ambt-tabs__dot--ok',
} as const;
