import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { countBadgeClassNames } from '../classNames';

const rules = readScssRules('src/core/CountBadge/styles.scss');

/** Литералы значка — `Rail.dc.html` и `Topbar.dc.html` (CH-10.3). jsdom стилей не применяет. */
describe('CountBadge styles', () => {
  it('рисует пилюлю --err 16 высотой с моно 10/500', () => {
    expect(scssDeclarations(rules, `.${countBadgeClassNames.root}`)).toStrictEqual({
      display: 'inline-block',
      flex: 'none',
      'box-sizing': 'border-box',
      'min-width': '16px',
      height: '16px',
      padding: '0 4px',
      'border-radius': 'var(--rp)',
      background: 'var(--err)',
      color: 'var(--bgS)',
      'font-family': 'var(--fm)',
      'font-size': '10px',
      'font-weight': '500',
      'line-height': '16px',
      'text-align': 'center',
      'white-space': 'nowrap',
    });
  });

  it('обводит значок на 2px цветом рейла --surface', () => {
    expect(scssDeclarations(rules, `.${countBadgeClassNames.ringed}`)).toStrictEqual({
      'box-shadow': '0 0 0 2px var(--surface)',
    });
  });
});
