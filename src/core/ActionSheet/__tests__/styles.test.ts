import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { actionSheetClassNames } from '../classNames';

const rules = readScssRules('src/core/ActionSheet/styles.scss');

/**
 * Состояния пункта листа: jsdom стилей не применяет, и без этих проверок откат
 * правила в `styles.scss` оставлял бы CI зелёным.
 */
describe('ActionSheetItem styles', () => {
  // Пункт, выключенный без потери фокуса (`aria-disabled`, лист меню с
  // клавиатурой): курсор тот же, что у `disabled`, а фокус виден по фону.
  it('treats aria-disabled like disabled and still shows the keyboard focus', () => {
    expect(
      scssDeclarations(rules, `.${actionSheetClassNames.item}[aria-disabled='true']`),
    ).toStrictEqual({ cursor: 'default' });
    expect(
      scssDeclarations(rules, `.${actionSheetClassNames.item}:focus-visible:not(:disabled)`),
    ).toStrictEqual({ background: 'var(--s2)' });
  });

  // Подсказка листа соразмерна пункту 15px: 12.5 — шаг пояснения меню из панели в
  // лист (:812 11px → :1405 12px) от подсказки панели 11.5 (:792). Остальное — как
  // у подсказки панели. Высота пункта 56 остаётся.
  it('draws the hint under the label at the sheet scale', () => {
    expect(scssDeclarations(rules, `.${actionSheetClassNames.itemHint}`)).toStrictEqual({
      display: 'block',
      'margin-top': '1px',
      overflow: 'hidden',
      color: 'var(--sub)',
      'font-size': '12.5px',
      'font-weight': '400',
      'line-height': '1.4',
      'text-overflow': 'ellipsis',
      'white-space': 'nowrap',
    });
    expect(scssDeclarations(rules, `.${actionSheetClassNames.itemText}`)).toStrictEqual({
      flex: '1 0 0',
      'min-width': '0',
    });
    expect(
      scssDeclarations(
        rules,
        `.${actionSheetClassNames.itemText} > .${actionSheetClassNames.itemLabel}`,
      ),
    ).toStrictEqual({ display: 'block' });
    expect(scssDeclarations(rules, `.${actionSheetClassNames.item}`)).toMatchObject({
      height: '56px',
      'font-size': '15px',
    });
  });

  // Подсказка держит 4.5:1 на листе только без прозрачности (ADR-034, расчёт у
  // правила): погашенный пункт листа гасится цветом, а не `opacity`.
  it('keeps the hint of a disabled item opaque', () => {
    expect(scssDeclarations(rules, `.${actionSheetClassNames.itemDisabled}`)).toStrictEqual({
      color: 'var(--sub)',
    });
    expect(rules.filter((rule) => 'opacity' in rule.declarations)).toStrictEqual([]);
  });
});
