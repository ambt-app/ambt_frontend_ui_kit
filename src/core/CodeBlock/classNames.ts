/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const codeBlockClassNames = {
  root: 'ambt-code-block',
  header: 'ambt-code-block__header',
  /** Подпись в шапке: «~/.cursor/mcp.json», «Терминал». */
  caption: 'ambt-code-block__caption',
  button: 'ambt-code-block__button',
  /** «Скопировано»: подпись и галочка --ok. */
  buttonCopied: 'ambt-code-block__button--copied',
  /** Код без переноса, с горизонтальной прокруткой. */
  code: 'ambt-code-block__code',
  /** Объявление «Скопировано» для скринридера: на экране его нет. */
  status: 'ambt-code-block__status',
} as const;
