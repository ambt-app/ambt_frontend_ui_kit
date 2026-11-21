/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const wikiPageChipClassNames = {
  root: 'ambt-wiki-page-chip',
  /** Компактный размер (K-15): чип в отрывке строки уведомления. */
  compact: 'ambt-wiki-page-chip--compact',
  /** Пунктир и --sub: в корзине, архивное пространство, нет доступа, удалена. */
  off: 'ambt-wiki-page-chip--off',
  icon: 'ambt-wiki-page-chip__icon',
  title: 'ambt-wiki-page-chip__title',
  note: 'ambt-wiki-page-chip__note',
} as const;
