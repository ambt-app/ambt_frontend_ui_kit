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
  /** Список со своей прокруткой — над сноской (K-44). */
  listScroll: 'ambt-mention__list--scroll',
  option: 'ambt-mention__option',
  /** Пункт, на котором стоит выбор: стрелки, наведение, Enter выберет его. */
  optionActive: 'ambt-mention__option--active',
  text: 'ambt-mention__text',
  label: 'ambt-mention__label',
  /** Имя и бейдж одной строкой (`MentionOption.badge`). */
  line: 'ambt-mention__line',
  hint: 'ambt-mention__hint',
  /** «Никого не нашли…», «Список участников не загрузился…», загрузка. */
  status: 'ambt-mention__status',
  /** Подсказка страниц вики «[[» (K-44): строка с иконкой, пространством и номером. */
  rootPages: 'ambt-mention--pages',
  icon: 'ambt-mention__icon',
  meta: 'ambt-mention__meta',
  /** Подсветка совпадения с набранным в названии (K-44). */
  mark: 'ambt-mention__mark',
  /** Сноска под списком: «Показаны первые 20 — уточните запрос». */
  note: 'ambt-mention__note',
  /** Подпись загрузки только для скринридера: на экране — скелет (NF-17.8). */
  statusHidden: 'ambt-mention__status--hidden',
  skeleton: 'ambt-mention__skeleton',
  skeletonIcon: 'ambt-mention__skeleton-icon',
  skeletonText: 'ambt-mention__skeleton-text',
  skeletonBar: 'ambt-mention__skeleton-bar',
} as const;
