import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { filterChipClassNames as c } from '../classNames';

const rules = readScssRules('src/core/FilterChip/styles.scss');

/** Литералы — `ChatSearch.dc.html`, ряд фильтров (CH-12.1–CH-12.3). jsdom стилей не применяет. */
describe('FilterChip styles', () => {
  it('пилюля 28: рамка --line, радиус --rp, 12.5', () => {
    expect(scssDeclarations(rules, `.${c.root}`)).toMatchObject({
      display: 'inline-flex',
      height: '28px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rp)',
      background: 'transparent',
      color: 'var(--ink)',
      'font-size': '12.5px',
      'white-space': 'nowrap',
    });
  });

  it('включённая — заливка и рамка --ink, текст --bgS', () => {
    expect(scssDeclarations(rules, `.${c.on}`)).toStrictEqual({
      'border-color': 'var(--ink)',
      background: 'var(--ink)',
      color: 'var(--bgS)',
    });
  });

  it('тело: зазор 6, поля 10; с ✕ правого поля нет — его несёт ✕', () => {
    expect(scssDeclarations(rules, `.${c.main}`)).toMatchObject({
      gap: '6px',
      padding: '0 10px',
      height: '100%',
    });
    expect(scssDeclarations(rules, `.${c.dismissible} .${c.main}`)).toStrictEqual({
      'padding-right': '0',
    });
    expect(scssDeclarations(rules, `.${c.dismiss}`)).toMatchObject({
      padding: '0 10px 0 6px',
      'align-self': 'stretch',
    });
  });

  it('▾ — 9, иконка ✕ — 10', () => {
    expect(scssDeclarations(rules, `.${c.caret}`)).toMatchObject({ 'font-size': '9px' });
    expect(scssDeclarations(rules, `.${c.dismiss} svg`)).toMatchObject({
      width: '10px',
      height: '10px',
    });
  });

  it('на узком чип 36', () => {
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${c.root}`)).toStrictEqual({
      height: '36px',
    });
  });

  it('фокус — кольцо кита 2px --accent с отступом 2', () => {
    expect(scssDeclarations(rules, `.${c.main}:focus-visible`)).toStrictEqual({
      outline: '2px solid var(--accent)',
      'outline-offset': '2px',
    });
  });
});
