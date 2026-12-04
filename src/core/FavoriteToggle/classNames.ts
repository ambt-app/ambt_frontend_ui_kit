/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const favoriteToggleClassNames = {
  root: 'ambt-favorite-toggle',
  /** Без рамки, 28 и значок 18: карточка доски. */
  ghostCompact: 'ambt-favorite-toggle--ghost-compact',
  /** Без рамки, 32 и значок 18: строка менеджера сохранённых фильтров. */
  ghostList: 'ambt-favorite-toggle--ghost-list',
  /** Без рамки, 32 и значок 20: шапка доски рядом с `h1`. */
  ghost: 'ambt-favorite-toggle--ghost',
  /** В рамке --line, 30 и значок 16: строка над заголовком шторки задачи. */
  outline: 'ambt-favorite-toggle--outline',
  /** Отмечена: заливка значка, --accT. */
  pressed: 'ambt-favorite-toggle--pressed',
  /**
   * Неотмеченная видна только при наведении на хозяина (`revealHost`) и в
   * собственном фокусе; на касании и уже 768 — всегда (NF-23.4, 23.5, 23.3).
   */
  reveal: 'ambt-favorite-toggle--reveal',
  /** Класс хозяина для `reveal`: карточка, на наведение которой звезда проявляется. */
  revealHost: 'ambt-favorite-reveal-host',
} as const;
