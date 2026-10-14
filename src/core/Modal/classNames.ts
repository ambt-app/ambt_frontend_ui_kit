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
  sizeMedium: 'ambt-modal--medium',
  sizeWide: 'ambt-modal--wide',
  busy: 'ambt-modal--busy',
  overflow: 'ambt-modal--overflow',
  overflowEnd: 'ambt-modal--overflow-end',
  closing: 'ambt-modal--closing',
  expanded: 'ambt-modal--expanded',
  panel: 'ambt-modal__panel',
  grabber: 'ambt-modal__grabber',
  handle: 'ambt-modal__handle',
  scroll: 'ambt-modal__scroll',
  header: 'ambt-modal__header',
  heading: 'ambt-modal__heading',
  title: 'ambt-modal__title',
  subtitle: 'ambt-modal__subtitle',
  meta: 'ambt-modal__meta',
  metaWarning: 'ambt-modal__meta--warning',
  close: 'ambt-modal__close',
  closeText: 'ambt-modal__close--text',
  body: 'ambt-modal__body',
  bodyDescribed: 'ambt-modal__body--described',
  description: 'ambt-modal__description',
  actions: 'ambt-modal__actions',
  actionsFill: 'ambt-modal__actions--fill',
  actionsStart: 'ambt-modal__actions-start',
  actionsSpacer: 'ambt-modal__actions-spacer',
} as const;
