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
  trigger: 'ambt-inline-edit__trigger',
  text: 'ambt-inline-edit__text',
  field: 'ambt-inline-edit__field',
  hint: 'ambt-inline-edit__hint',
} as const;
