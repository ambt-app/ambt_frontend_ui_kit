/**
 * Имена классов продублированы литералами, а не импортированы из CSS-модуля:
 * импорт `*.module.scss` затянул бы стили в тот вход пакета, который его сделал,
 * и каждый фреймворковый вход эмитил бы свою копию одного и того же CSS.
 * Источник правды по самим правилам — `styles.scss` рядом; классы там ровно эти.
 */
export const uploadZoneClassNames = {
  root: 'ambt-upload-zone',
  zone: 'ambt-upload-zone__zone',
  zoneOver: 'ambt-upload-zone__zone--over',
  action: 'ambt-upload-zone__action',
  hint: 'ambt-upload-zone__hint',
  hintIcon: 'ambt-upload-zone__hint-icon',
  area: 'ambt-upload-drop-area',
  areaOverlay: 'ambt-upload-drop-area__overlay',
  areaFrame: 'ambt-upload-drop-area__frame',
  areaCard: 'ambt-upload-drop-area__card',
  areaText: 'ambt-upload-drop-area__text',
  areaHint: 'ambt-upload-drop-area__hint',
} as const;
