/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const avatarClassNames = {
  root: 'ambt-avatar',
  size20: 'ambt-avatar--20',
  size24: 'ambt-avatar--24',
  size28: 'ambt-avatar--28',
  size30: 'ambt-avatar--30',
  size64: 'ambt-avatar--64',
  size76: 'ambt-avatar--76',
  primary: 'ambt-avatar--primary',
  secondary: 'ambt-avatar--secondary',
  onColor: 'ambt-avatar--on-color',
  // Ступень кегля выше доли стороны — есть только у плашки 20.
  initialsLarge: 'ambt-avatar--initials-large',
} as const;
