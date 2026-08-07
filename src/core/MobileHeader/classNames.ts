/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const mobileHeaderClassNames = {
  /** Внешняя обёртка: один корневой DOM-узел (sentinel + sticky header). */
  shell: 'ambt-mobile-header-shell',
  root: 'ambt-mobile-header',
  open: 'ambt-mobile-header--open',
  stuck: 'ambt-mobile-header--stuck',
  stickySentinel: 'ambt-mobile-header__sticky-sentinel',
  bar: 'ambt-mobile-header__bar',
  brand: 'ambt-mobile-header__brand',
  logo: 'ambt-mobile-header__logo',
  title: 'ambt-mobile-header__title',
  toggle: 'ambt-mobile-header__toggle',
  toggleIcon: 'ambt-mobile-header__toggle-icon',
  overlay: 'ambt-mobile-header__overlay',
  overlayEnter: 'ambt-mobile-header__overlay--enter',
  overlayExit: 'ambt-mobile-header__overlay--exit',
  navShell: 'ambt-mobile-header__nav-shell',
  nav: 'ambt-mobile-header__nav',
  item: 'ambt-mobile-header__item',
  itemActive: 'ambt-mobile-header__item--active',
  itemLabel: 'ambt-mobile-header__item-label',
  itemDot: 'ambt-mobile-header__item-dot',
  footer: 'ambt-mobile-header__footer',
  logout: 'ambt-mobile-header__logout',
  logoutIcon: 'ambt-mobile-header__logout-icon',
  version: 'ambt-mobile-header__version',
} as const;
