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
  // у подсказки панели, и так же переносится, а не режется многоточием. Пункт без
  // подсказки остаётся ровно 56.
  it('draws the hint under the label at the sheet scale', () => {
    expect(scssDeclarations(rules, `.${actionSheetClassNames.itemHint}`)).toStrictEqual({
      display: 'block',
      'margin-top': '1px',
      color: 'var(--sub)',
      'font-size': '12.5px',
      'font-weight': '400',
      'line-height': '1.4',
      'overflow-wrap': 'anywhere',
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

  // Две строки колонки растут при переносе подсказки и при увеличенном только
  // тексте, а px-высота пункта — нет: колонка вылезла бы на соседние пункты. Пункт
  // с подсказкой растёт от 56; поля 7 оставляют его ровно 56 на 100% (расчёт у
  // правила). Модификатор идёт после базового правила и перекрывает высоту.
  it('lets an item with a hint grow from the height of 56', () => {
    const selectors = rules.map((rule) => rule.selector);

    expect(scssDeclarations(rules, `.${actionSheetClassNames.itemWithHint}`)).toStrictEqual({
      height: 'auto',
      'min-height': '56px',
      'padding-top': '7px',
      'padding-bottom': '7px',
    });
    expect(selectors.indexOf(`.${actionSheetClassNames.itemWithHint}`)).toBeGreaterThan(
      selectors.indexOf(`.${actionSheetClassNames.item}`),
    );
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
