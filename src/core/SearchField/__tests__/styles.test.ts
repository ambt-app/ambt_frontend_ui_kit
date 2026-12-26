import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { searchFieldClassNames as c } from '../classNames';

const rules = readScssRules('src/core/SearchField/styles.scss');
const NARROW = '@media (max-width: 767px)';

/** Литералы — `ChatSearch.dc.html` (CH-12) и `ChatFind.dc.html` (CH-13). jsdom стилей не применяет. */
describe('SearchField styles', () => {
  it('поле 36: подложка --s2, рамка --line, радиус --ri, тень --shI', () => {
    expect(scssDeclarations(rules, `.${c.root}`)).toMatchObject({
      display: 'flex',
      gap: '8px',
      height: '36px',
      padding: '0 10px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--ri)',
      background: 'var(--s2)',
      'box-shadow': 'var(--shI)',
    });
  });

  it('фокус красит рамку --accT', () => {
    expect(scssDeclarations(rules, `.${c.root}:focus-within`)).toStrictEqual({
      'border-color': 'var(--accT)',
    });
  });

  it('md: лупа 16, текст 14, очистка 20 с иконкой 12', () => {
    expect(scssDeclarations(rules, `.${c.icon}`)).toMatchObject({ width: '16px', height: '16px' });
    expect(scssDeclarations(rules, `.${c.control}`)).toMatchObject({ 'font-size': '14px' });
    expect(scssDeclarations(rules, `.${c.clear}`)).toMatchObject({ width: '20px', height: '20px' });
    expect(scssDeclarations(rules, `.${c.clear} svg`)).toMatchObject({
      width: '12px',
      height: '12px',
    });
  });

  it('sm: высота 32, лупа 15, текст 13.5', () => {
    expect(scssDeclarations(rules, `.${c.sm}`)).toStrictEqual({ height: '32px' });
    expect(scssDeclarations(rules, `.${c.sm} .${c.icon}`)).toStrictEqual({
      width: '15px',
      height: '15px',
    });
    expect(scssDeclarations(rules, `.${c.sm} .${c.control}`)).toStrictEqual({
      'font-size': '13.5px',
    });
  });

  it('на узком md — 44, sm — 40', () => {
    expect(scssDeclarations(rules, `${NARROW} .${c.root}`)).toStrictEqual({ height: '44px' });
    expect(scssDeclarations(rules, `${NARROW} .${c.sm}`)).toStrictEqual({ height: '40px' });
  });

  it('родной крестик WebKit у type="search" спрятан', () => {
    expect(scssDeclarations(rules, `.${c.control}::-webkit-search-cancel-button`)).toMatchObject({
      display: 'none',
    });
  });
});
