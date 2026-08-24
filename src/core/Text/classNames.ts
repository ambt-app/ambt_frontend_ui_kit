/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const textClassNames = {
  root: 'ambt-text',
  'heading-h1': 'ambt-text--heading-h1',
  'heading-h2': 'ambt-text--heading-h2',
  'heading-h3': 'ambt-text--heading-h3',
  'heading-display': 'ambt-text--heading-display',
  'subtitle-bold': 'ambt-text--subtitle-bold',
  subtitle: 'ambt-text--subtitle',
  'subtitle-medium': 'ambt-text--subtitle-medium',
  'body-large': 'ambt-text--body-large',
  'body-large-medium': 'ambt-text--body-large-medium',
  'body-regular': 'ambt-text--body-regular',
  'body-medium': 'ambt-text--body-medium',
  'body-small': 'ambt-text--body-small',
  caption: 'ambt-text--caption',
  'label-medium': 'ambt-text--label-medium',
  'label-regular': 'ambt-text--label-regular',
  'label-small': 'ambt-text--label-small',
  link: 'ambt-text--link',
  'link-small': 'ambt-text--link-small',
  nav: 'ambt-text--nav',
  button: 'ambt-text--button',
  badge: 'ambt-text--badge',
  'mono-key': 'ambt-text--mono-key',
  'mono-key-small': 'ambt-text--mono-key-small',
} as const;
