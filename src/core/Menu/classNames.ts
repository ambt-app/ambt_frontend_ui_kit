/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const menuClassNames = {
  panel: 'ambt-menu',
  /** Облик `toolbar`: «Ещё ▾» и фильтр в шапке доски (прототип :450, :440). */
  panelToolbar: 'ambt-menu--toolbar',
  /** Облик `toolbar-wide` (кадр CH-10.5.3): поверх `toolbar` возвращает фон --sfDD с размытием. */
  panelToolbarWide: 'ambt-menu--toolbar-wide',
  header: 'ambt-menu__header',
  back: 'ambt-menu__back',
  title: 'ambt-menu__title',
  note: 'ambt-menu__note',
  chevron: 'ambt-menu__chevron',
  /** Группа пунктов выбора с подписью (K-53): `role="group"` с `aria-labelledby`. */
  group: 'ambt-menu__group',
  groupLabel: 'ambt-menu__group-label',
  /** Подпись группы в листе: `--fl` .1em, поля 14 20 6. */
  groupLabelSheet: 'ambt-menu__group-label--sheet',
  sheetLayer: 'ambt-menu-sheet',
  sheetBackdrop: 'ambt-menu-sheet__backdrop',
  sheet: 'ambt-menu-sheet__surface',
  /**
   * Список пунктов листа — узел с `role="menu"` (L3-24g). Ручка-кнопка и
   * заголовок стоят над ним, вне роли: кнопке внутри меню не место. Шапка
   * остаётся на месте, прокручивается список.
   */
  sheetList: 'ambt-menu-sheet__list',
  /** Слот `sheetHeader` листа — между заголовком и списком, вне `role="menu"`. */
  sheetHeader: 'ambt-menu-sheet__header',
  sheetBackIcon: 'ambt-menu-sheet__back-icon',
  sheetNote: 'ambt-menu-sheet__note',
} as const;

/**
 * Атрибут кнопки возврата из подменю. По нему роль отличает «‹» от пунктов:
 * возврат не закрывает меню и не получает фокус первым.
 */
export const MENU_BACK_ATTRIBUTE = 'data-ambt-menu-back';
