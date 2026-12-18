/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const imageViewerClassNames = {
  root: 'ambt-image-viewer',
  window: 'ambt-image-viewer__window',
  header: 'ambt-image-viewer__header',
  info: 'ambt-image-viewer__info',
  name: 'ambt-image-viewer__name',
  meta: 'ambt-image-viewer__meta',
  counter: 'ambt-image-viewer__counter',
  close: 'ambt-image-viewer__close',
  area: 'ambt-image-viewer__area',
  areaGallery: 'ambt-image-viewer__area--gallery',
  image: 'ambt-image-viewer__image',
  state: 'ambt-image-viewer__state',
  nav: 'ambt-image-viewer__nav',
  navPrev: 'ambt-image-viewer__nav--prev',
  navNext: 'ambt-image-viewer__nav--next',
  caption: 'ambt-image-viewer__caption',
} as const;
