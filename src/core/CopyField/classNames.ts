/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const copyFieldClassNames = {
  root: 'ambt-copy-field',
  /** Буфер недоступен: рамка значения --accT, текст выделен. */
  failed: 'ambt-copy-field--failed',
  label: 'ambt-copy-field__label',
  /** Строка над полем при недоступном буфере — текст потребителя. */
  notice: 'ambt-copy-field__notice',
  row: 'ambt-copy-field__row',
  value: 'ambt-copy-field__value',
  button: 'ambt-copy-field__button',
  /** «Скопировано»: подпись и галочка --ok. */
  buttonCopied: 'ambt-copy-field__button--copied',
  /** Объявление «Скопировано» для скринридера: на экране его нет. */
  status: 'ambt-copy-field__status',
} as const;
