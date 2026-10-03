import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { popoverClassNames } from '../classNames';

const rules = readScssRules('src/core/Popover/styles.scss');

/**
 * Лист поповера на узком экране (ADR-058). Слой, затемнение и поверхность —
 * общие `.ambt-sheet*` (их охраняет тест `ActionSheet`), здесь — только то, чем
 * поповер отличается.
 */
describe('Popover sheet styles', () => {
  // Фокус по умолчанию уходит на саму поверхность (tabindex="-1"), как у
  // панели: кольцо на ней загоралось бы при каждом открытии.
  it('hides the focus ring of the sheet surface, as the panel does', () => {
    expect(scssDeclarations(rules, `.${popoverClassNames.sheet}`)).toStrictEqual({
      outline: 'none',
    });
    expect(scssDeclarations(rules, `.${popoverClassNames.panel}`)).toMatchObject({
      outline: 'none',
    });
  });

  // Слой листа остаётся перехватчиком поповера: его фолбэк `z-index` (910, над
  // шторкой) и сброс UA стоят на `.ambt-popover`, который у листа тоже на слое.
  // Своих правил у модификатора нет — координаты, ширину и план лист не берёт.
  it('keeps the layer of the popover under the sheet', () => {
    expect(scssDeclarations(rules, `.${popoverClassNames.layer}`)).toMatchObject({
      'z-index': '910',
      overflow: 'hidden',
      'overscroll-behavior': 'contain',
    });
    expect(scssDeclarations(rules, `.${popoverClassNames.layerSheet}`)).toStrictEqual({});
  });
});
