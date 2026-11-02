/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const personCardClassNames = {
  root: 'ambt-person-card',
  top: 'ambt-person-card__top',
  close: 'ambt-person-card__close',
  scroll: 'ambt-person-card__scroll',
  header: 'ambt-person-card__header',
  identity: 'ambt-person-card__identity',
  name: 'ambt-person-card__name',
  position: 'ambt-person-card__position',
  facts: 'ambt-person-card__facts',
  fact: 'ambt-person-card__fact',
  factLabel: 'ambt-person-card__fact-label',
  factValue: 'ambt-person-card__fact-value',
  email: 'ambt-person-card__email',
  blocks: 'ambt-person-card__blocks',
  placeholder: 'ambt-person-card__placeholder',
  placeholderName: 'ambt-person-card__placeholder--name',
  placeholderLine: 'ambt-person-card__placeholder--line',
  section: 'ambt-person-card__section',
  sectionTitle: 'ambt-person-card__section-title',
} as const;
