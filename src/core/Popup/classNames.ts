/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const popupClassNames = {
  root: 'ambt-popup',
  item: 'ambt-popup__item',
  itemNormal: 'ambt-popup__item--normal',
  itemDanger: 'ambt-popup__item--danger',
  itemMuted: 'ambt-popup__item--muted',
  itemDisabled: 'ambt-popup__item--disabled',
  /** Выбранный пункт списка выбора: подпись 600 (K-07, K-17). */
  itemSelected: 'ambt-popup__item--selected',
  itemIcon: 'ambt-popup__item-icon',
  itemDot: 'ambt-popup__item-dot',
  /** Колонка подписи и подсказки — только когда подсказка передана. */
  itemText: 'ambt-popup__item-text',
  itemLabel: 'ambt-popup__item-label',
  itemHint: 'ambt-popup__item-hint',
  itemCounter: 'ambt-popup__item-counter',
  itemKey: 'ambt-popup__item-key',
  itemTrailing: 'ambt-popup__item-trailing',
} as const;
