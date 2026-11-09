/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const personCardClassNames = {
  root: 'ambt-person-card',
  head: 'ambt-person-card__head',
  identity: 'ambt-person-card__identity',
  names: 'ambt-person-card__names',
  name: 'ambt-person-card__name',
  position: 'ambt-person-card__position',
  close: 'ambt-person-card__close',
  body: 'ambt-person-card__body',
  facts: 'ambt-person-card__facts',
  fact: 'ambt-person-card__fact',
  factLabel: 'ambt-person-card__fact-label',
  factValue: 'ambt-person-card__fact-value',
  email: 'ambt-person-card__email',
  section: 'ambt-person-card__section',
  sectionTitle: 'ambt-person-card__section-title',
  sectionEmpty: 'ambt-person-card__section-empty',
  /** Блок грузится (NF-16.9): три полосы под подписью. */
  sectionSkeleton: 'ambt-person-card__section-skeleton',
  sectionBar: 'ambt-person-card__section-bar',
  row: 'ambt-person-card__row',
  /** Задача в архиве: ключ и название --sub, без точки, значок типа без цвета. */
  rowArchived: 'ambt-person-card__row--archived',
  /** Высота 40 и на ≤ 767 — блоки задач под страницей вики (WK-07.24). */
  rowDense: 'ambt-person-card__row--dense',
  rowType: 'ambt-person-card__row-type',
  rowTypeStory: 'ambt-person-card__row-type--story',
  rowTypeBug: 'ambt-person-card__row-type--bug',
  rowTypeEpic: 'ambt-person-card__row-type--epic',
  rowKey: 'ambt-person-card__row-key',
  rowTitle: 'ambt-person-card__row-title',
  rowStatus: 'ambt-person-card__row-status',
  rowDot: 'ambt-person-card__row-dot',
  rowDotProgress: 'ambt-person-card__row-dot--progress',
  rowDotDone: 'ambt-person-card__row-dot--done',
  more: 'ambt-person-card__more',
} as const;
