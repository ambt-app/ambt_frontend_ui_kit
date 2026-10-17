/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const mentionSuggestClassNames = {
  root: 'ambt-mention',
  /** Ниже 768 — над полем во всю его ширину, строки под палец (NF-07.5). */
  rootSheet: 'ambt-mention--sheet',
  /** Лист редактора на 375: во всю ширину над панелью и клавиатурой (WK-14.6). */
  rootDocked: 'ambt-mention--docked',
  list: 'ambt-mention__list',
  option: 'ambt-mention__option',
  /** Пункт, на котором стоит выбор: стрелки, наведение, Enter выберет его. */
  optionActive: 'ambt-mention__option--active',
  text: 'ambt-mention__text',
  label: 'ambt-mention__label',
  hint: 'ambt-mention__hint',
  /** «Никого не нашли…», «Список участников не загрузился…», загрузка. */
  status: 'ambt-mention__status',
} as const;
