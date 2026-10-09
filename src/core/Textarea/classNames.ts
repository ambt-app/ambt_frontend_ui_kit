/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const textareaClassNames = {
  root: 'ambt-textarea',
  label: 'ambt-textarea__label',
  field: 'ambt-textarea__field',
  control: 'ambt-textarea__control',
  /**
   * Поле растёт по тексту (`autoGrow`): высоту ставит ядро
   * (`fitTextareaHeight`), нижний предел — `rows`, верхний — `max-height`.
   */
  controlAutoGrow: 'ambt-textarea__control--auto-grow',
  errorMessage: 'ambt-textarea__error',
  hint: 'ambt-textarea__hint',
  error: 'ambt-textarea--error',
  disabled: 'ambt-textarea--disabled',
} as const;
