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
  close: 'ambt-image-viewer__close',
  area: 'ambt-image-viewer__area',
  image: 'ambt-image-viewer__image',
} as const;
