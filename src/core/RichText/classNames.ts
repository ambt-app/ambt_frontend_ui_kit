/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const richTextClassNames = {
  root: 'ambt-rich-text',
  rootReadOnly: 'ambt-rich-text--read-only',
  rootCompact: 'ambt-rich-text--compact',
  /** 375: сокращённая панель стоит над клавиатурой (поле в фокусе, клавиатура выехала). */
  rootDocked: 'ambt-rich-text--docked',
  /** Строка набора чата: поле растёт до 8 строк и прокручивается (CH-4.10.5, K-64). */
  rootChat: 'ambt-rich-text--chat',
  /** Поле набора чата выше предела длины: рамка `--err` (CH-4.5.2; AMBT-635). */
  rootOverLimit: 'ambt-rich-text--over-limit',
  /** Под полем набора виден счётчик: поле ужато до 72 (375 — 96), CH-4.5.1…4.5.3. */
  rootCounter: 'ambt-rich-text--counter',
  /** Панелька над выделением (1440): всплывает, а не стоит над полем (CH-4.10.6, K-64). */
  toolbarBubble: 'ambt-rich-text__toolbar-bubble',
  /** «?» в конце панели chat — глиф вместо значка (K-64). */
  toolHelp: 'ambt-rich-text__tool-help',
  /** Плотный текст полей трекера 13.5 (K-55, K-57; ADR-078). */
  rootTracker: 'ambt-rich-text--tracker',
  toolbarBar: 'ambt-rich-text__toolbar-bar',
  toolbarDock: 'ambt-rich-text__toolbar-dock',
  toolbar: 'ambt-rich-text__toolbar',
  toolbarCompact: 'ambt-rich-text__toolbar--compact',
  /** Панель профиля chat: свой класс, а не потомок корня, — панель может стоять вне его (`toolbarContainer`). */
  toolbarChat: 'ambt-rich-text__toolbar--chat',
  tool: 'ambt-rich-text__tool',
  toolStyle: 'ambt-rich-text__tool-style',
  toolStyleCaret: 'ambt-rich-text__tool-style-caret',
  toolSeparator: 'ambt-rich-text__tool-separator',
  hint: 'ambt-rich-text__hint',
  hintText: 'ambt-rich-text__hint-text',
  hintShortcut: 'ambt-rich-text__hint-shortcut',
  hintHide: 'ambt-rich-text__hint-hide',
  slash: 'ambt-rich-text__slash',
  slashSheet: 'ambt-rich-text__slash--sheet',
  slashTitle: 'ambt-rich-text__slash-title',
  slashOption: 'ambt-rich-text__slash-option',
  slashGlyph: 'ambt-rich-text__slash-glyph',
  slashLabel: 'ambt-rich-text__slash-label',
  slashShortcut: 'ambt-rich-text__slash-shortcut',
  slashEmpty: 'ambt-rich-text__slash-empty',
  link: 'ambt-rich-text__link',
  linkActions: 'ambt-rich-text__link-actions',
  linkAnchor: 'ambt-rich-text__link-anchor',
  upload: 'ambt-rich-text__upload',
  uploadFailed: 'ambt-rich-text__upload--failed',
  uploadName: 'ambt-rich-text__upload-name',
  uploadProgress: 'ambt-rich-text__upload-progress',
  uploadBar: 'ambt-rich-text__upload-bar',
  uploadPercent: 'ambt-rich-text__upload-percent',
  uploadCancel: 'ambt-rich-text__upload-cancel',
  uploadError: 'ambt-rich-text__upload-error',
  fileInput: 'ambt-rich-text__file-input',
  cellMenu: 'ambt-rich-text__cell-menu',
  dropLine: 'ambt-rich-text__drop-line',
  dropCursor: 'ambt-rich-text__dropcursor',
  tableLock: 'ambt-rich-text__table-lock',
  content: 'ambt-rich-text__content',
  /** Флажок пункта, который не отметить: чужой комментарий, нет права (K-55). */
  checkReadOnly: 'ambt-rich-text__check--read-only',
  /** Флажок задачи в архиве: как только показ, бледнее. */
  checkDisabled: 'ambt-rich-text__check--disabled',
  error: 'ambt-rich-text__error',
  mention: 'ambt-rich-text__mention',
  mentionFormer: 'ambt-rich-text__mention--former',
  /** Упоминание в чтении открывает карточку человека: ссылка или кнопка. */
  mentionLink: 'ambt-rich-text__mention--link',
  /** Упоминание меня (CH-8.3.1): заливка --accent, текст --accInk. Только у человека. */
  mentionSelf: 'ambt-rich-text__mention--self',
  /** Текст в своём пузыре чата (`--accSoft`): упоминания без подложки (CH-8.3). */
  rootOwnBubble: 'ambt-rich-text--own-bubble',
  taskRef: 'ambt-rich-text__task',
  /** Узел страницы вики (`pageRef`) — чип K-38. */
  pageRef: 'ambt-rich-text__page',
  /** Узел сообщения чата (`messageRef`) — чип K-63. */
  messageRef: 'ambt-rich-text__message',
  image: 'ambt-rich-text__image',
  imageSmall: 'ambt-rich-text__image--small',
  imageSelected: 'ambt-rich-text__image--selected',
  imageBox: 'ambt-rich-text__image-box',
  imagePicture: 'ambt-rich-text__image-picture',
  imageMissing: 'ambt-rich-text__image-missing',
  imageMissingIcon: 'ambt-rich-text__image-missing-icon',
  imageCaption: 'ambt-rich-text__image-caption',
  imageControls: 'ambt-rich-text__image-controls',
  imageWidths: 'ambt-rich-text__image-widths',
  imageWidthsLegend: 'ambt-rich-text__image-widths-legend',
  imageWidth: 'ambt-rich-text__image-width',
  imageCaptionField: 'ambt-rich-text__image-caption-field',
} as const;
