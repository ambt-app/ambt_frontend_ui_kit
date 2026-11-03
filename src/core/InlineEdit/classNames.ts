/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const inlineEditClassNames = {
  root: 'ambt-inline-edit',
  title: 'ambt-inline-edit--title',
  body: 'ambt-inline-edit--body',
  multiline: 'ambt-inline-edit--multiline',
  empty: 'ambt-inline-edit--empty',
  /** Ошибка правки (K-33): рамка поля --err, текст под полем. */
  error: 'ambt-inline-edit--error',
  /** Поле многострочной правки растёт по тексту до высоты шторки (TW-14.40). */
  autoGrow: 'ambt-inline-edit--auto-grow',
  trigger: 'ambt-inline-edit__trigger',
  text: 'ambt-inline-edit__text',
  field: 'ambt-inline-edit__field',
  hint: 'ambt-inline-edit__hint',
  errorMessage: 'ambt-inline-edit__error',
  /**
   * Оформленный покой (K-45, X-TW.1): строка с подписью поля и кнопкой
   * «Изменить», под ней — текст потребителя с чипами и ссылками.
   */
  head: 'ambt-inline-edit__head',
  label: 'ambt-inline-edit__label',
  editButton: 'ambt-inline-edit__edit',
  editIcon: 'ambt-inline-edit__edit-icon',
  rich: 'ambt-inline-edit__rich',
} as const;
