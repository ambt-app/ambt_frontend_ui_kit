import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { versionListClassNames } from '../classNames';

const rules = readScssRules('src/core/VersionList/styles.scss');

/** История версий (K-27; `WikiHistory.dc.html`, WK-19). jsdom стилей не применяет. */
describe('VersionList styles', () => {
  it('кладёт строку колонкой 8/12 с радиусом --ri (WikiHistory :30)', () => {
    expect(scssDeclarations(rules, `.${versionListClassNames.row}`)).toMatchObject({
      display: 'flex',
      'flex-direction': 'column',
      gap: '2px',
      padding: '8px 12px',
      'border-radius': 'var(--ri)',
      background: 'transparent',
    });
  });

  it('отмечает открытую версию подложкой --s2 и маркером --mw --accent', () => {
    expect(scssDeclarations(rules, `.${versionListClassNames.rowSelected}`)).toStrictEqual({
      background: 'var(--s2)',
    });
    expect(scssDeclarations(rules, `.${versionListClassNames.rowSelected}::before`)).toMatchObject({
      top: '9px',
      bottom: '9px',
      left: '0',
      width: 'var(--mw)',
      background: 'var(--accent)',
    });
  });

  it('рисует кольцо фокуса внутрь строки', () => {
    expect(scssDeclarations(rules, `.${versionListClassNames.row}:focus-visible`)).toStrictEqual({
      outline: '2px solid var(--accent)',
      'outline-offset': '-2px',
    });
  });

  it('набирает заголовок 13.5/500 и мету 12.5 --sub в одну строку', () => {
    expect(scssDeclarations(rules, `.${versionListClassNames.title}`)).toMatchObject({
      'font-size': '13.5px',
      'font-weight': '500',
      'white-space': 'nowrap',
      'text-overflow': 'ellipsis',
    });
    expect(scssDeclarations(rules, `.${versionListClassNames.meta}`)).toMatchObject({
      color: 'var(--sub)',
      'font-size': '12.5px',
      'white-space': 'nowrap',
    });
  });
});
