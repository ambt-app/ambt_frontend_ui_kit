/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const buttonClassNames = {
  root: 'ambt-button',
  primary: 'ambt-button--primary',
  secondary: 'ambt-button--secondary',
  ghost: 'ambt-button--ghost',
  error: 'ambt-button--error',
  link: 'ambt-button--link',
  toneDefault: 'ambt-button--tone-default',
  toneAccent: 'ambt-button--tone-accent',
  toneMuted: 'ambt-button--tone-muted',
  toneDanger: 'ambt-button--tone-danger',
  dashed: 'ambt-button--dashed',
  small: 'ambt-button--small',
  compact: 'ambt-button--compact',
  normal: 'ambt-button--normal',
  large: 'ambt-button--large',
  touch: 'ambt-button--touch',
  composer: 'ambt-button--composer',
  iconOnly: 'ambt-button--icon-only',
  iconSize13: 'ambt-button--icon-13',
  iconSize15: 'ambt-button--icon-15',
  loading: 'ambt-button--loading',
  icon: 'ambt-button__icon',
  label: 'ambt-button__label',
  spinner: 'ambt-button__spinner',
} as const;
