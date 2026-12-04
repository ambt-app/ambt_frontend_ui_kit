import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { tableClassNames as c } from '../classNames';

const rules = readScssRules('src/core/Table/styles.scss');

/** Шапка группы NF-25: полоса 40 на --s2 с линией снизу, зазор 12 у не первой. */
describe('Table group row styles', () => {
  it('контейнер прокрутки даёт место кольцу ячейки-триггера, как сортировке', () => {
    expect(scssDeclarations(rules, '.ambt-table__scroll:has(.ambt-cell-button)')).toStrictEqual({
      'margin-inline': '-4px',
      'padding-inline': '4px',
    });
  });

  it('полоса шапки — 40, поля 0 6, --s2, линия снизу', () => {
    expect(scssDeclarations(rules, `.${c.groupBar}`)).toMatchObject({
      'min-height': '40px',
      padding: '0 6px',
      'border-bottom': 'var(--bw) solid var(--line)',
      background: 'var(--s2)',
    });
  });

  it('строка «ещё» — поля 4 0, по центру, линия снизу', () => {
    expect(scssDeclarations(rules, `.${c.groupMoreCell}`)).toStrictEqual({
      padding: '4px 0',
      'border-bottom': 'var(--bw) solid var(--line)',
      'text-align': 'center',
    });
  });

  it('ячейка без полей, у не первой группы — зазор 12 сверху', () => {
    expect(scssDeclarations(rules, `.${c.groupCell}`)).toStrictEqual({ padding: '0' });
    expect(scssDeclarations(rules, `.${c.groupCell}.${c.groupCellSpaced}`)).toStrictEqual({
      'padding-top': '12px',
    });
  });
});
