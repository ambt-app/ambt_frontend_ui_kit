/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const actionSheetClassNames = {
  root: 'ambt-action-sheet',
  grabber: 'ambt-action-sheet__grabber',
  handle: 'ambt-action-sheet__handle',
  content: 'ambt-action-sheet__content',
  title: 'ambt-action-sheet__title',
  item: 'ambt-action-sheet__item',
  itemNormal: 'ambt-action-sheet__item--normal',
  itemDanger: 'ambt-action-sheet__item--danger',
  itemDisabled: 'ambt-action-sheet__item--disabled',
  /** Выбранный пункт списка выбора: подпись 600, как у `PopupItem`. */
  itemSelected: 'ambt-action-sheet__item--selected',
  /** Пункт с подсказкой растёт от высоты 56, а не держит её жёстко. */
  itemWithHint: 'ambt-action-sheet__item--with-hint',
  itemIcon: 'ambt-action-sheet__item-icon',
  /** Колонка подписи и подсказки — только когда подсказка передана. */
  itemText: 'ambt-action-sheet__item-text',
  itemLabel: 'ambt-action-sheet__item-label',
  itemHint: 'ambt-action-sheet__item-hint',
  itemTrailing: 'ambt-action-sheet__item-trailing',
} as const;
