/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const commentClassNames = {
  root: 'ambt-comment',
  /** Чужой комментарий, пришедший живьём: 12% --accent и рамка --accT. */
  highlighted: 'ambt-comment--highlighted',
  /** Автор ушёл из организации: «Бывший участник», имя и плашка --sub. */
  former: 'ambt-comment--former',
  avatar: 'ambt-comment__avatar',
  main: 'ambt-comment__main',
  header: 'ambt-comment__header',
  author: 'ambt-comment__author',
  /** Подпись с меткой автора (`authorBadge`): имя и метка не разрываются переносом. */
  authorGroup: 'ambt-comment__author-group',
  time: 'ambt-comment__time',
  edited: 'ambt-comment__edited',
  actions: 'ambt-comment__actions',
  body: 'ambt-comment__body',
  /** Упоминание в тексте: «@К. Кузнецова» акцентом. */
  mention: 'ambt-comment__mention',
  /** Упоминание открывает карточку человека: ссылка или кнопка (ADR-074). */
  mentionLink: 'ambt-comment__mention--link',
  /** Ссылка http(s) в тексте: подчёркнутая --accT, в новой вкладке. */
  link: 'ambt-comment__link',
  edit: 'ambt-comment__edit',
  editFooter: 'ambt-comment__edit-footer',
  editHint: 'ambt-comment__edit-hint',
} as const;
