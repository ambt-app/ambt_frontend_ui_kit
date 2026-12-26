/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const findBarClassNames = {
  root: 'ambt-find-bar',
  /** Строка в панели треда: поля 16, поле на всю ширину, без «Расширенного поиска». */
  panel: 'ambt-find-bar--panel',
  field: 'ambt-find-bar__field',
  status: 'ambt-find-bar__status',
  /** «Нет совпадений»: статус цветом `--err`. */
  statusError: 'ambt-find-bar__status--error',
  nav: 'ambt-find-bar__nav',
  prev: 'ambt-find-bar__nav--prev',
  next: 'ambt-find-bar__nav--next',
  advanced: 'ambt-find-bar__advanced',
  close: 'ambt-find-bar__close',
} as const;
