/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const richTextClassNames = {
  root: 'ambt-rich-text',
  rootReadOnly: 'ambt-rich-text--read-only',
  content: 'ambt-rich-text__content',
  error: 'ambt-rich-text__error',
  mention: 'ambt-rich-text__mention',
  mentionFormer: 'ambt-rich-text__mention--former',
  taskRef: 'ambt-rich-text__task',
  image: 'ambt-rich-text__image',
  imageSmall: 'ambt-rich-text__image--small',
  imageSelected: 'ambt-rich-text__image--selected',
  imageBox: 'ambt-rich-text__image-box',
  imagePicture: 'ambt-rich-text__image-picture',
  imageMissing: 'ambt-rich-text__image-missing',
  imageCaption: 'ambt-rich-text__image-caption',
  imageControls: 'ambt-rich-text__image-controls',
  imageWidths: 'ambt-rich-text__image-widths',
  imageWidthsLegend: 'ambt-rich-text__image-widths-legend',
  imageWidth: 'ambt-rich-text__image-width',
  imageCaptionField: 'ambt-rich-text__image-caption-field',
} as const;
