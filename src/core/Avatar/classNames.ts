/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const avatarClassNames = {
  root: 'ambt-avatar',
  size20: 'ambt-avatar--20',
  size22: 'ambt-avatar--22',
  size24: 'ambt-avatar--24',
  size26: 'ambt-avatar--26',
  size28: 'ambt-avatar--28',
  size30: 'ambt-avatar--30',
  /** Строка уведомления (K-15, NF-11): плашка актёра 32. */
  size32: 'ambt-avatar--32',
  size40: 'ambt-avatar--40',
  /** Пустое ЛС (кадр `emptyDm`, AMBT-653): малое семейство, инициалы 14. */
  size48: 'ambt-avatar--48',
  size64: 'ambt-avatar--64',
  size76: 'ambt-avatar--76',
  primary: 'ambt-avatar--primary',
  secondary: 'ambt-avatar--secondary',
  onColor: 'ambt-avatar--on-color',
  /** Бывший участник: заглушка с иконкой человека (K-46). */
  former: 'ambt-avatar--former',
  /** Фотография на всю плашку (K-46). */
  image: 'ambt-avatar__image',
} as const;
