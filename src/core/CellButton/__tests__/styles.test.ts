import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { cellButtonClassNames as c } from '../classNames';

const rules = readScssRules('src/core/CellButton/styles.scss');

/** Литералы NF-25 из `TableScreen` (функция `EB`, ячейки правки). */
describe('CellButton styles', () => {
  it('шире ячейки на 16, 32, поля 0 6 0 8 выносом −6 −8, рамка прозрачная', () => {
    expect(scssDeclarations(rules, `.${c.root}`)).toMatchObject({
      gap: '4px',
      width: 'calc(100% + 16px)',
      'min-height': '32px',
      margin: '-6px -8px',
      padding: '0 6px 0 8px',
      border: 'var(--bw) solid transparent',
      'border-radius': 'var(--ri)',
      background: 'transparent',
      font: 'inherit',
    });
  });

  it('в последнем столбце Table — вынос только влево', () => {
    expect(scssDeclarations(rules, `.ambt-table__cell:last-child > .${c.root}`)).toStrictEqual({
      width: 'calc(100% + 8px)',
      'margin-right': '0',
    });
  });

  it('в первом столбце Table — вынос только вправо', () => {
    expect(scssDeclarations(rules, `.ambt-table__cell:first-child > .${c.root}`)).toStrictEqual({
      width: 'calc(100% + 8px)',
      'margin-left': '0',
    });
  });

  it('наведение — --s2 и рамка --line; открыт — рамка --accT; фокус — кольцо 2 с отступом 1', () => {
    expect(scssDeclarations(rules, `.${c.root}:hover`)).toStrictEqual({
      'border-color': 'var(--line)',
      background: 'var(--s2)',
    });
    expect(scssDeclarations(rules, `.${c.open}`)).toStrictEqual({
      'border-color': 'var(--accT)',
      background: 'var(--s2)',
    });
    expect(scssDeclarations(rules, `.${c.open}:hover`)).toStrictEqual({
      'border-color': 'var(--accT)',
      background: 'var(--s2)',
    });
    expect(scssDeclarations(rules, `.${c.root}:focus-visible`)).toStrictEqual({
      outline: '2px solid var(--accent)',
      'outline-offset': '1px',
    });
  });

  it('шеврон 14 скрыт в покое, виден при наведении, фокусе и открытом пикере', () => {
    expect(scssDeclarations(rules, `.${c.chevron}`)).toMatchObject({
      width: '14px',
      height: '14px',
      color: 'var(--sub)',
      opacity: '0',
    });
    for (const selector of [
      `.${c.root}:hover .${c.chevron}`,
      `.${c.root}:focus-visible .${c.chevron}`,
      `.${c.open} .${c.chevron}`,
    ]) {
      expect(scssDeclarations(rules, selector)).toStrictEqual({ opacity: '1' });
    }
  });

  it('значение с многоточием; при сохранении — 0.7', () => {
    expect(scssDeclarations(rules, `.${c.value}`)).toMatchObject({
      'min-width': '0',
      'text-overflow': 'ellipsis',
      'white-space': 'nowrap',
    });
    expect(scssDeclarations(rules, `.${c.saving} .${c.value}`)).toStrictEqual({ opacity: '0.7' });
  });
});
