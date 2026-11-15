/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const avatarStackClassNames = {
  root: 'ambt-avatar-stack',
  /** Стопка — кнопка: открывает список (NF-08.5), фокус и цель 44 на узком. */
  interactive: 'ambt-avatar-stack--interactive',
  /** Кольцо цвета подложки, на которой лежит стопка. */
  ringPanel: 'ambt-avatar-stack--ring-panel',
  ringPage: 'ambt-avatar-stack--ring-page',
  ringSurface: 'ambt-avatar-stack--ring-surface',
  item: 'ambt-avatar-stack__item',
  /** «+N» — плашка того же размера на непрозрачной подложке. */
  more: 'ambt-avatar-stack__more',
  /** «Никто не следит» — текст вместо стопки. */
  empty: 'ambt-avatar-stack__empty',
} as const;
