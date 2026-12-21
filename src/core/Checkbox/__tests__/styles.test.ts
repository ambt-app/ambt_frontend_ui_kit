import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';

const checkbox = readScssRules('src/core/Checkbox/styles.scss');
const radio = readScssRules('src/core/Radio/styles.scss');
const layout = readScssRules('src/styles/layout.scss');
const root = scssDeclarations(layout, ':root');

// AMBT-611: отступ подсказки под подписью — переменная кита, а не литерал в продукте (ADR-031).
describe('Checkbox / Radio label indent', () => {
  it('derives the checkbox indent from the box and the gap the component itself uses', () => {
    expect(root['--chkBox']).toBe('20px');
    expect(root['--chkGap']).toBe('9px');
    expect(root['--chkInd']).toBe('calc(var(--chkBox) + var(--chkGap))');

    expect(scssDeclarations(checkbox, '.ambt-checkbox').gap).toBe('var(--chkGap)');
    const control = scssDeclarations(checkbox, '.ambt-checkbox__control');
    expect([control.width, control.height]).toEqual(['var(--chkBox)', 'var(--chkBox)']);
  });

  it('derives the radio indent from the ring and the gap the component itself uses', () => {
    expect(root['--rdoBox']).toBe('16px');
    expect(root['--rdoGap']).toBe('10px');
    expect(root['--rdoInd']).toBe('calc(var(--rdoBox) + var(--rdoGap))');

    expect(scssDeclarations(radio, '.ambt-radio').gap).toBe('var(--rdoGap)');
    const control = scssDeclarations(radio, '.ambt-radio__control');
    expect([control.width, control.height]).toEqual(['var(--rdoBox)', 'var(--rdoBox)']);
  });
});

// AMBT-611: подпись включённого Checkbox — 600, как в кадрах (CH-3.11) и как у выбранного Radio.
describe('Checkbox label weight', () => {
  it('keeps the label regular and makes the checked one semibold, like Radio', () => {
    expect(scssDeclarations(checkbox, '.ambt-checkbox__label')['font-weight']).toBe('400');
    expect(
      scssDeclarations(checkbox, '.ambt-checkbox--checked .ambt-checkbox__label')['font-weight'],
    ).toBe('600');
    expect(scssDeclarations(radio, '.ambt-radio--checked .ambt-radio__label')['font-weight']).toBe(
      '600',
    );
  });
});
