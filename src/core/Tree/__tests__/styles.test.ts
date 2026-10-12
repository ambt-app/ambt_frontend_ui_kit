import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { treeClassNames } from '../classNames';

const rules = readScssRules('src/core/Tree/styles.scss');

/** Дерево страниц (K-19; `WikiTree.dc.html` :30–59). jsdom стилей не применяет. */
describe('Tree styles', () => {
  it('ставит ряд 30 с полями 0 8, радиусом --ri и кеглем 13.5', () => {
    expect(scssDeclarations(rules, `.${treeClassNames.row}`)).toMatchObject({
      'min-height': '30px',
      margin: '0 8px',
      gap: '2px',
      'border-radius': 'var(--ri)',
      'font-size': '13.5px',
    });
  });

  it('отмечает открытую подложкой --s2 и маркером --mw у левого края', () => {
    expect(scssDeclarations(rules, `.${treeClassNames.rowSelected}`)).toStrictEqual({
      background: 'var(--s2)',
    });
    expect(scssDeclarations(rules, `.${treeClassNames.rowSelected}::before`)).toMatchObject({
      top: '7px',
      bottom: '7px',
      left: '0',
      width: 'var(--mw)',
      background: 'var(--accent)',
    });
  });

  it('поворачивает шеврон свёрнутого вправо и прячет «+» до наведения', () => {
    expect(scssDeclarations(rules, `.${treeClassNames.toggle} svg`)).toMatchObject({
      transform: 'rotate(-90deg)',
    });
    expect(scssDeclarations(rules, `.${treeClassNames.toggleOpen} svg`)).toStrictEqual({
      transform: 'none',
    });
    expect(scssDeclarations(rules, `.${treeClassNames.add}`)).toMatchObject({
      width: '24px',
      height: '24px',
      visibility: 'hidden',
    });
    expect(
      scssDeclarations(rules, `.${treeClassNames.row}:focus-within .${treeClassNames.add}`),
    ).toStrictEqual({ visibility: 'visible' });
  });

  it('увеличивает лист 375: ряд 44, кегль 15, «+» 36', () => {
    expect(scssDeclarations(rules, `.${treeClassNames.lg} .${treeClassNames.row}`)).toStrictEqual({
      'min-height': '44px',
      'font-size': '15px',
    });
    expect(scssDeclarations(rules, `.${treeClassNames.lg} .${treeClassNames.add}`)).toStrictEqual({
      width: '36px',
      height: '36px',
    });
  });
});
