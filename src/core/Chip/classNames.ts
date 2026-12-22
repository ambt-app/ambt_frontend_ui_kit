/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const chipClassNames = {
  root: 'ambt-chip',
  disabled: 'ambt-chip--disabled',
  /** Ушедший человек (кадр CH-3.8.3): пунктир, серый. */
  gone: 'ambt-chip--gone',
  /** Чип людей в 28 (кадр DmModal «Кому»): с заглушкой аватара, подпись 13. */
  md: 'ambt-chip--md',
  /** `md` без ✕ — чип «Уже в беседе» кадра DmModal: справа поле 10, подложка --s2. */
  fixed: 'ambt-chip--fixed',
  avatar: 'ambt-chip__avatar',
  dot: 'ambt-chip__dot',
  label: 'ambt-chip__label',
  dismiss: 'ambt-chip__dismiss',
} as const;
