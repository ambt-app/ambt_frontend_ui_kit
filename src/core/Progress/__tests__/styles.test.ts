import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { progressClassNames } from '../classNames';

const rules = readScssRules('src/core/Progress/styles.scss');

/** Числа кадра K-12 (страница 08): высота 6, зазор 2, радиус --rp, три краски. */
describe('Progress styles', () => {
  it('draws a 6px bar with 2px gaps that takes the width of its place', () => {
    expect(scssDeclarations(rules, `.${progressClassNames.root}`)).toStrictEqual({
      display: 'flex',
      gap: '2px',
      width: '100%',
      height: '6px',
    });
  });

  // Доля — от длины за вычетом зазоров; наименьшей ширины в кадре нет.
  it('shares the length by the grow factor alone', () => {
    expect(scssDeclarations(rules, `.${progressClassNames.segment}`)).toStrictEqual({
      flex: '0 1 0',
      'border-radius': 'var(--rp)',
    });
  });

  it('paints done, in progress and todo with --ok, --accent and --line', () => {
    expect(scssDeclarations(rules, `.${progressClassNames.segmentDone}`)).toStrictEqual({
      background: 'var(--ok)',
    });
    expect(scssDeclarations(rules, `.${progressClassNames.segmentInProgress}`)).toStrictEqual({
      background: 'var(--accent)',
    });
    expect(scssDeclarations(rules, `.${progressClassNames.segmentTodo}`)).toStrictEqual({
      background: 'var(--line)',
    });
  });
});
