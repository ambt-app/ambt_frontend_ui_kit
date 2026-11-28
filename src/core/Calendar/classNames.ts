/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const calendarClassNames = {
  root: 'ambt-calendar',
  shortcuts: 'ambt-calendar__shortcuts',
  shortcut: 'ambt-calendar__shortcut',
  shortcutDanger: 'ambt-calendar__shortcut--danger',
  shortcutMuted: 'ambt-calendar__shortcut--muted',
  /** Кнопка границы периода, которую поставит следующий выбор дня. */
  shortcutActive: 'ambt-calendar__shortcut--active',
  header: 'ambt-calendar__header',
  nav: 'ambt-calendar__nav',
  title: 'ambt-calendar__title',
  grid: 'ambt-calendar__grid',
  row: 'ambt-calendar__row',
  weekday: 'ambt-calendar__weekday',
  day: 'ambt-calendar__day',
  daySelected: 'ambt-calendar__day--selected',
  dayToday: 'ambt-calendar__day--today',
  dayPast: 'ambt-calendar__day--past',
  /** День между границами периода (TW-21.47). */
  dayInRange: 'ambt-calendar__day--in-range',
} as const;
