/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const drawerClassNames = {
  layer: 'ambt-drawer',
  layerClosing: 'ambt-drawer--closing',
  /** Шторка слева от края рейла (K-31). */
  layerLeft: 'ambt-drawer--left',
  /** Узкая панель справа — карточка человека (ADR-074, решение 9). */
  layerNarrow: 'ambt-drawer--narrow',
  panel: 'ambt-drawer__panel',
  /** Панель без полей кита: шапку рисует содержимое. */
  panelFlush: 'ambt-drawer__panel--flush',
  /**
   * Раскладка шторки без слоя (`DrawerContent`): шапка, тело, полоса и подвал.
   * В обычной панели поля несёт панель, в `flush` — сама раскладка.
   */
  content: 'ambt-drawer__content',
  header: 'ambt-drawer__header',
  headerOverline: 'ambt-drawer__header--overline',
  overline: 'ambt-drawer__overline',
  info: 'ambt-drawer__info',
  title: 'ambt-drawer__title',
  subtitle: 'ambt-drawer__subtitle',
  close: 'ambt-drawer__close',
  body: 'ambt-drawer__body',
  /**
   * Полоса над подвалом, вне прокрутки тела (`dock`): поле комментария шторки
   * задачи (NF-07.1…07.4). Прибита к низу панели, как подвал.
   */
  dock: 'ambt-drawer__dock',
  actions: 'ambt-drawer__actions',
  actionsStart: 'ambt-drawer__actions-start',
  actionsSpacer: 'ambt-drawer__actions-spacer',
} as const;
