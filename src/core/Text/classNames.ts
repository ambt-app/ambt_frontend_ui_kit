/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const textClassNames = {
  root: 'ambt-text',
  'display-h1': 'ambt-text--display-h1',
  'display-h2': 'ambt-text--display-h2',
  'body-regular': 'ambt-text--body-regular',
  'body-small': 'ambt-text--body-small',
  'body-medium': 'ambt-text--body-medium',
  'body-accent': 'ambt-text--body-accent',
  'body-title-medium': 'ambt-text--body-title-medium',
  'body-title-accent': 'ambt-text--body-title-accent',
  'body-item-medium': 'ambt-text--body-item-medium',
  'body-caption': 'ambt-text--body-caption',
  'mono-label': 'ambt-text--mono-label',
  'mono-small': 'ambt-text--mono-small',
  'mono-caps': 'ambt-text--mono-caps',
} as const;
