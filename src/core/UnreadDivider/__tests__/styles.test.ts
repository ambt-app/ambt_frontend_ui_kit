import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { unreadDividerClassNames } from '../classNames';

const rules = readScssRules('src/core/UnreadDivider/styles.scss');

/** Литералы — `ChatFeed.dc.html`, ветка `isNew` (CH-10.4.1). jsdom стилей не применяет. */
describe('UnreadDivider styles', () => {
  it('держит ряд: зазор 12, поля 6 сверху и снизу', () => {
    expect(scssDeclarations(rules, `.${unreadDividerClassNames.root}`)).toStrictEqual({
      display: 'flex',
      gap: '12px',
      'align-items': 'center',
      'box-sizing': 'border-box',
      width: '100%',
      padding: '6px 0',
    });
  });

  it('красит линию --err толщиной --bw', () => {
    expect(scssDeclarations(rules, `.${unreadDividerClassNames.line}`)).toStrictEqual({
      flex: '1 0 0',
      'min-width': '0',
      height: 'var(--bw)',
      background: 'var(--err)',
    });
  });

  it('набирает подпись моно 11 капсом с трекингом .06em цветом --err', () => {
    expect(scssDeclarations(rules, `.${unreadDividerClassNames.label}`)).toStrictEqual({
      flex: 'none',
      color: 'var(--err)',
      'font-family': 'var(--fm)',
      'font-size': '11px',
      'letter-spacing': '0.06em',
      'text-transform': 'uppercase',
      'white-space': 'nowrap',
    });
  });
});
