/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const entityDrawerStateClassNames = {
  root: 'ambt-entity-state',
  head: 'ambt-entity-state__head',
  /** Шапка сущности над панелью — слот потребителя (WK-32.10, WK-32.15). */
  header: 'ambt-entity-state__header',
  close: 'ambt-entity-state__close',
  body: 'ambt-entity-state__body',
  panel: 'ambt-entity-state__panel',
  icon: 'ambt-entity-state__icon',
  title: 'ambt-entity-state__title',
  text: 'ambt-entity-state__text',
  action: 'ambt-entity-state__action',
  skeleton: 'ambt-entity-state__skeleton',
  bar: 'ambt-entity-state__bar',
  barAvatar: 'ambt-entity-state__bar--avatar',
  barOverline: 'ambt-entity-state__bar--overline',
  barTitle: 'ambt-entity-state__bar--title',
  barMeta: 'ambt-entity-state__bar--meta',
  barLine: 'ambt-entity-state__bar--line',
} as const;
