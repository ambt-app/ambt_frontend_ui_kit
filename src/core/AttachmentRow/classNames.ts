/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const attachmentRowClassNames = {
  root: 'ambt-attachment-row',
  uploading: 'ambt-attachment-row--uploading',
  error: 'ambt-attachment-row--error',
  compact: 'ambt-attachment-row--compact',
  sheet: 'ambt-attachment-row--sheet',
  named: 'ambt-attachment-row--named',
  nameLink: 'ambt-attachment-row__name-link',
  origin: 'ambt-attachment-row__origin',
  more: 'ambt-attachment-row__more',
  icon: 'ambt-attachment-row__icon',
  body: 'ambt-attachment-row__body',
  name: 'ambt-attachment-row__name',
  head: 'ambt-attachment-row__head',
  tail: 'ambt-attachment-row__tail',
  fullName: 'ambt-attachment-row__full-name',
  meta: 'ambt-attachment-row__meta',
  progress: 'ambt-attachment-row__progress',
  progressText: 'ambt-attachment-row__progress-text',
  errorText: 'ambt-attachment-row__error-text',
  actions: 'ambt-attachment-row__actions',
} as const;
