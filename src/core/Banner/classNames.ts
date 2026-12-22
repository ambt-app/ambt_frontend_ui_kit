/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const bannerClassNames = {
  root: 'ambt-banner',
  icon: 'ambt-banner__icon',
  copy: 'ambt-banner__copy',
  title: 'ambt-banner__title',
  description: 'ambt-banner__description',
  action: 'ambt-banner__action',
  info: 'ambt-banner--info',
  warning: 'ambt-banner--warning',
  danger: 'ambt-banner--danger',
  neutral: 'ambt-banner--neutral',
  notice: 'ambt-banner--notice',
  unread: 'ambt-banner--unread',
  attention: 'ambt-banner--attention',
} as const;
