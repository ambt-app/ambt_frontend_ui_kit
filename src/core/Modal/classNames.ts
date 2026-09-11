/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const modalClassNames = {
  root: 'ambt-modal',
  sizeNarrow: 'ambt-modal--narrow',
  sizeDefault: 'ambt-modal--default',
  sizeWide: 'ambt-modal--wide',
  closing: 'ambt-modal--closing',
  expanded: 'ambt-modal--expanded',
  panel: 'ambt-modal__panel',
  grabber: 'ambt-modal__grabber',
  handle: 'ambt-modal__handle',
  scroll: 'ambt-modal__scroll',
  header: 'ambt-modal__header',
  title: 'ambt-modal__title',
  subtitle: 'ambt-modal__subtitle',
  close: 'ambt-modal__close',
  body: 'ambt-modal__body',
  actions: 'ambt-modal__actions',
  actionsStart: 'ambt-modal__actions-start',
  actionsSpacer: 'ambt-modal__actions-spacer',
} as const;
