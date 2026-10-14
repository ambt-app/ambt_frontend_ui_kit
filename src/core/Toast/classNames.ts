/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const toastClassNames = {
  viewport: 'ambt-toast-viewport',
  viewportBottomRight: 'ambt-toast-viewport--bottom-right',
  root: 'ambt-toast',
  success: 'ambt-toast--success',
  error: 'ambt-toast--error',
  warning: 'ambt-toast--warning',
  info: 'ambt-toast--info',
  enter: 'ambt-toast--enter',
  exit: 'ambt-toast--exit',
  expanded: 'ambt-toast--expanded',
  accent: 'ambt-toast__accent',
  content: 'ambt-toast__content',
  header: 'ambt-toast__header',
  icon: 'ambt-toast__icon',
  title: 'ambt-toast__title',
  close: 'ambt-toast__close',
  descriptionWrap: 'ambt-toast__description-wrap',
  description: 'ambt-toast__description',
  descriptionClamped: 'ambt-toast__description--clamped',
  expand: 'ambt-toast__expand',
  action: 'ambt-toast__action',
} as const;
