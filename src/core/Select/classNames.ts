/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const selectClassNames = {
  root: 'ambt-select',
  open: 'ambt-select--open',
  error: 'ambt-select--error',
  disabled: 'ambt-select--disabled',
  multi: 'ambt-select--multi',
  // Маркерный: размер любой иконки селекта держит общий __icon (16px).
  search: 'ambt-select--search',
  // Встроенный список: строка поиска и listbox на месте, без поля и портала.
  embedded: 'ambt-select--embedded',
  compact: 'ambt-select--compact',
  /** Поле 44 ниже 768 (`size: 'touch'`), шире — обычное. */
  touch: 'ambt-select--touch',
  label: 'ambt-select__label',
  field: 'ambt-select__field',
  value: 'ambt-select__value',
  /**
   * Значок перед подписью выбранного в закрытом поле (`renderValueIcon` /
   * `#value-icon`): уровень приоритета в «Новой задаче» (TW-13.36…13.38).
   */
  valueIcon: 'ambt-select__value-icon',
  placeholder: 'ambt-select__placeholder',
  chips: 'ambt-select__chips',
  chipsMeasure: 'ambt-select__chips-measure',
  chipsOverflow: 'ambt-select__chips-overflow',
  icon: 'ambt-select__icon',
  iconOpen: 'ambt-select__icon--open',
  searchInput: 'ambt-select__search',
  dropdown: 'ambt-select__dropdown',
  /**
   * Слой листа селекта на узком экране (ADR-058). Слой, затемнение и
   * поверхность — общие `.ambt-sheet*`; у селекта свой только фолбэк `z-index`.
   */
  sheet: 'ambt-select-sheet',
  list: 'ambt-select__list',
  /**
   * Список ведут с клавиатуры. На тач-устройстве (`hover: none`) рамка
   * активного пункта в листе — только с этим модификатором (ADR-058).
   */
  listKeyboard: 'ambt-select__list--keyboard',
  /**
   * Строки пикера K-17. Модификатор на списке, а не на корне: у отдельного
   * селекта список уезжает порталом из-под корня.
   */
  listPicker: 'ambt-select__list--picker',
  option: 'ambt-select__option',
  optionActive: 'ambt-select__option--active',
  optionSelected: 'ambt-select__option--selected',
  optionDisabled: 'ambt-select__option--disabled',
  optionText: 'ambt-select__option-text',
  optionLabel: 'ambt-select__option-label',
  // Тон и гарнитура — модификаторы подписи, а не пункта: плашка инициалов
  // гарнитуры своей не задаёт и унаследовала бы моно от пункта.
  optionLabelMuted: 'ambt-select__option-label--muted',
  optionLabelAccent: 'ambt-select__option-label--accent',
  optionLabelMono: 'ambt-select__option-label--mono',
  optionHint: 'ambt-select__option-hint',
  optionMark: 'ambt-select__option-mark',
  optionMeta: 'ambt-select__option-meta',
  optionBadge: 'ambt-select__option-badge',
  optionLine: 'ambt-select__option-line',
  optionIcon: 'ambt-select__option-icon',
  optionKey: 'ambt-select__option-key',
  /**
   * Пробел между ключом и названием нулевой ширины: зазор даёт поле ключа, а
   * пробел нужен имени пункта — без него скринридер читал бы «DEV-3Онбординг».
   */
  optionKeyGap: 'ambt-select__option-key-gap',
  /** Пояснение-последствие в строке пикера — `--warn`. */
  optionHintWarn: 'ambt-select__option-hint--warn',
  optionSeparator: 'ambt-select__option-separator',
  footer: 'ambt-select__footer',
  swatch: 'ambt-select__swatch',
  empty: 'ambt-select__empty',
  errorMessage: 'ambt-select__error',
} as const;
