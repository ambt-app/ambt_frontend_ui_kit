import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { actionSheetClassNames } from '../../ActionSheet/classNames';
import { popoverClassNames } from '../../Popover/classNames';
import { separatorClassNames } from '../../Separator/classNames';
import { sheetClassNames } from '../../shared/sheet';
import { menuClassNames } from '../classNames';

const rules = readScssRules('src/core/Menu/styles.scss');
const popoverRules = readScssRules('src/core/Popover/styles.scss');
const separatorRules = readScssRules('src/core/Separator/styles.scss');
const sheetRules = readScssRules('src/core/ActionSheet/styles.scss');

/**
 * Числа меню из прототипа (ADR-032): jsdom стилей не применяет, и без этих
 * проверок откат литерала в `styles.scss` оставлял бы CI зелёным.
 */
describe('Menu styles', () => {
  // :801 — поверхность меню та же, что у панели поповера (:1146), кроме отступа.
  it('reuses the popover surface for the prototype panel at :801', () => {
    expect(scssDeclarations(popoverRules, `.${popoverClassNames.panel}`)).toMatchObject({
      'box-sizing': 'border-box',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rc)',
      background: 'var(--sfDD)',
      'box-shadow': 'var(--sh)',
      'backdrop-filter': 'var(--bf)',
      animation: 'omFade 0.12s ease-out',
    });
    expect(
      scssDeclarations(rules, `.${popoverClassNames.panel}.${menuClassNames.panel}`),
    ).toStrictEqual({ padding: '6px' });
    expect(scssDeclarations(rules, `.${menuClassNames.panel}`)).toMatchObject({
      'z-index': '150',
      inset: 'auto',
      margin: '0',
    });
  });

  // :450 — «Ещё ▾»: фон --surface и без появления. Остальное у поверхности
  // общее с :801, и модификатор его не трогает.
  it('repaints the toolbar surface of the prototype at :450', () => {
    expect(
      scssDeclarations(rules, `.${popoverClassNames.panel}.${menuClassNames.panelToolbar}`),
    ).toStrictEqual({ background: 'var(--surface)', animation: 'none' });
  });

  // CH-10.5.3 (ChatReadMenu): фон --sfDD с размытием, в Инее и Линзе панель не непрозрачна. Только
  // фон: появления нет и ширина — от плана, а не от стиля.
  it('gives the wide toolbar the --sfDD surface of the frame', () => {
    expect(
      scssDeclarations(rules, `.${popoverClassNames.panel}.${menuClassNames.panelToolbarWide}`),
    ).toStrictEqual({ background: 'var(--sfDD)' });
  });

  // :802 и :804.
  it('draws the header of the prototype', () => {
    expect(scssDeclarations(rules, `.${menuClassNames.header}`)).toMatchObject({
      gap: '6px',
      padding: '5px 10px 7px',
    });
    expect(scssDeclarations(rules, `.${menuClassNames.title}`)).toStrictEqual({
      overflow: 'hidden',
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '10.5px',
      'letter-spacing': '0.08em',
      'text-overflow': 'ellipsis',
      'text-transform': 'uppercase',
      'white-space': 'nowrap',
    });
  });

  // :803 — «‹» 20×20.
  it('draws the back button of the prototype', () => {
    expect(scssDeclarations(rules, `.${menuClassNames.back}`)).toMatchObject({
      width: '20px',
      height: '20px',
      'margin-left': '-6px',
      padding: '0 0 2px',
      'border-radius': 'var(--ri)',
      color: 'var(--sub)',
      'font-size': '15px',
      'line-height': '1',
    });
    expect(scssDeclarations(rules, `.${menuClassNames.back}:hover`)).toStrictEqual({
      background: 'var(--s2)',
      color: 'var(--ink)',
    });
  });

  // :812 — пояснение панели; :1405 — пояснение листа.
  it('draws both notes of the prototype', () => {
    expect(scssDeclarations(rules, `.${menuClassNames.note}`)).toMatchObject({
      padding: '6px 10px 4px',
      color: 'var(--sub)',
      'font-size': '11px',
      'line-height': '1.45',
    });
    expect(scssDeclarations(rules, `.${menuClassNames.sheetNote}`)).toMatchObject({
      padding: '10px 20px 0',
      'font-size': '12px',
      'line-height': '1.45',
    });
  });

  // :807 и :812 — `border-top: 1px`, `margin: 5px 0` (решение владельца 14.09).
  // Перекрыто только в панели: у `Separator` вне меню (лист, витрина) числа кита.
  it('draws the separator of the prototype inside the panel only', () => {
    expect(
      scssDeclarations(rules, `.${menuClassNames.panel} .${separatorClassNames.root}`),
    ).toStrictEqual({ padding: '5px 0' });
    expect(
      scssDeclarations(rules, `.${menuClassNames.panel} .${separatorClassNames.line}`),
    ).toStrictEqual({ height: '1px' });
    expect(scssDeclarations(separatorRules, `.${separatorClassNames.root}`)).toMatchObject({
      padding: '4px 0',
    });
    expect(scssDeclarations(separatorRules, `.${separatorClassNames.line}`)).toMatchObject({
      height: 'var(--bw)',
    });
    // В листе черты нет вовсе: пункты отбиты линией сверху сами, и разделитель
    // поверх неё читался бы двойным. Листы прототипа (:1400–1404, :1382–1386)
    // разделителей не рисуют.
    expect(
      scssDeclarations(rules, `.${menuClassNames.sheetLayer} .${separatorClassNames.root}`),
    ).toStrictEqual({ display: 'none' });
  });

  // :1393 — слой листа и затемнение. Слой общий у ролей (ADR-058), у меню —
  // только свой фолбэк `z-index`.
  it('draws the sheet layer of the prototype', () => {
    expect(scssDeclarations(rules, `.${menuClassNames.sheetLayer}`)).toStrictEqual({
      'z-index': '100',
    });
    expect(scssDeclarations(sheetRules, `.${sheetClassNames.layer}`)).toMatchObject({
      overflow: 'hidden',
      'overscroll-behavior': 'contain',
    });
    expect(scssDeclarations(sheetRules, `.${sheetClassNames.backdrop}`)).toMatchObject({
      background: 'rgb(18 16 13 / 42%)',
      'backdrop-filter': 'var(--scrimBf)',
      animation: 'var(--oAnim)',
    });
  });

  // AMBT-402: слот над списком не сжимается, Compact в нём — вид 36, цель 44.
  it('keeps the sheet header in place and gives its compact buttons a 44 target', () => {
    expect(scssDeclarations(rules, `.${menuClassNames.sheetHeader}`)).toStrictEqual({
      flex: 'none',
    });
    const compact = `.${menuClassNames.sheetHeader} .ambt-button--compact`;
    expect(scssDeclarations(rules, compact)).toStrictEqual({ position: 'relative' });
    expect(scssDeclarations(rules, `${compact}::after`)).toMatchObject({
      position: 'absolute',
      height: '44px',
      transform: 'translateY(-50%)',
    });
  });

  // L3-24g: ручка и заголовок стоят на месте, прокручивается список. Свёрнутый
  // лист ниже половины слоя, и ручка, уехав со списком, унесла бы единственный
  // способ его раскрыть.
  it('pins the handle and the title of the sheet and scrolls the list', () => {
    const surface = `.${sheetClassNames.surface}.${menuClassNames.sheet}`;

    expect(scssDeclarations(rules, surface)).toStrictEqual({
      display: 'flex',
      'flex-direction': 'column',
      overflow: 'hidden',
    });
    expect(scssDeclarations(rules, `${surface} > .${actionSheetClassNames.root}`)).toStrictEqual({
      'flex-grow': '1',
      'min-height': '0',
    });
    expect(scssDeclarations(rules, `${surface} .${actionSheetClassNames.title}`)).toStrictEqual({
      flex: 'none',
    });
    expect(scssDeclarations(rules, `.${menuClassNames.sheetList}`)).toStrictEqual({
      'min-height': '0',
      'overflow-y': 'auto',
      'overscroll-behavior': 'contain',
    });
  });
});
