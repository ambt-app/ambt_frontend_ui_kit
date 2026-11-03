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
  /** Тон 12 % --accent — упоминание в описании задачи (TW-14.53, TW-14.56). */
  mentionTint: 'ambt-comment__mention--tint',
  /** Бывший участник: --sub, у тона — плашка --s2; не ссылка (K-41). */
  mentionFormer: 'ambt-comment__mention--former',
  /** Ссылка http(s) в тексте: подчёркнутая --accT, в новой вкладке. */
  link: 'ambt-comment__link',
  edit: 'ambt-comment__edit',
  editFooter: 'ambt-comment__edit-footer',
  editHint: 'ambt-comment__edit-hint',
} as const;
