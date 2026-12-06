/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const memberPickerClassNames = {
  root: 'ambt-member-picker',
  sheet: 'ambt-member-picker--sheet',
  add: 'ambt-member-picker__add',
  bar: 'ambt-member-picker__bar',
  search: 'ambt-member-picker__search',
  searchIcon: 'ambt-member-picker__search-icon',
  role: 'ambt-member-picker__role',
  list: 'ambt-member-picker__list',
  group: 'ambt-member-picker__group',
  option: 'ambt-member-picker__option',
  optionActive: 'ambt-member-picker__option--active',
  optionAdded: 'ambt-member-picker__option--added',
  copy: 'ambt-member-picker__copy',
  name: 'ambt-member-picker__name',
  note: 'ambt-member-picker__note',
  added: 'ambt-member-picker__added',
  status: 'ambt-member-picker__status',
  failed: 'ambt-member-picker__failed',
  hint: 'ambt-member-picker__hint',
  badge: 'ambt-member-badge',
  badgeDepartment: 'ambt-member-badge--department',
  badgeGone: 'ambt-member-badge--gone',
  row: 'ambt-member-row',
  rowSheet: 'ambt-member-row--sheet',
  rowGone: 'ambt-member-row--gone',
  rowCopy: 'ambt-member-row__copy',
  rowName: 'ambt-member-row__name',
  rowNote: 'ambt-member-row__note',
  rowRole: 'ambt-member-row__role',
  rowRoleText: 'ambt-member-row__role-text',
  rowSpacer: 'ambt-member-row__spacer',
} as const;
