import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { findBarClassNames as c } from '../classNames';

const rules = readScssRules('src/core/FindBar/styles.scss');
const NARROW = '@media (max-width: 767px)';

/** Литералы — `ChatFind.dc.html` (CH-13.1, CH-13.2). jsdom стилей не применяет. */
describe('FindBar styles', () => {
  it('строка: зазор 8, поля 8 24, нижняя линия, подложка --surface', () => {
    expect(scssDeclarations(rules, `.${c.root}`)).toMatchObject({
      display: 'flex',
      gap: '8px',
      padding: '8px 24px',
      'border-bottom': 'var(--bw) solid var(--line)',
      background: 'var(--surface)',
    });
  });

  it('поле тянется до 360; в панели треда — без предела, поля 16', () => {
    expect(scssDeclarations(rules, `.${c.field}`)).toStrictEqual({
      flex: '1',
      'max-width': '360px',
    });
    expect(scssDeclarations(rules, `.${c.panel} .${c.field}`)).toStrictEqual({
      'max-width': 'none',
    });
    expect(scssDeclarations(rules, `.${c.panel}`)).toStrictEqual({ padding: '8px 16px' });
  });

  it('счётчик — моно 12 --sub, «Нет совпадений» — --err', () => {
    expect(scssDeclarations(rules, `.${c.status}`)).toMatchObject({
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '12px',
    });
    expect(scssDeclarations(rules, `.${c.statusError}`)).toStrictEqual({ color: 'var(--err)' });
  });

  it('↑ ↓ и ✕ — квадрат 28; стрелки с рамкой, иконки 14 и 13', () => {
    expect(scssDeclarations(rules, `.${c.nav}`)).toMatchObject({
      width: '28px',
      height: '28px',
      border: 'var(--bw) solid var(--line)',
    });
    expect(scssDeclarations(rules, `.${c.close}`)).toMatchObject({
      width: '28px',
      height: '28px',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${c.nav} svg`)).toMatchObject({
      width: '14px',
      height: '14px',
    });
    expect(scssDeclarations(rules, `.${c.close} svg`)).toMatchObject({
      width: '13px',
      height: '13px',
    });
  });

  it('погашенные стрелки — 0.45', () => {
    expect(scssDeclarations(rules, `.${c.nav}:disabled`)).toMatchObject({ opacity: '0.45' });
  });

  it('«Расширенный поиск» — ссылка --accT 12.5 с подчёркиванием 1px, отступ 3', () => {
    expect(scssDeclarations(rules, `.${c.advanced}`)).toMatchObject({
      color: 'var(--accT)',
      'font-size': '12.5px',
      'text-decoration': 'underline',
      'text-decoration-thickness': '1px',
      'text-underline-offset': '3px',
    });
  });

  it('на 375 — две строки: поле и ✕, под ними счётчик, ссылка, ↑ ↓', () => {
    expect(scssDeclarations(rules, `${NARROW} .${c.root}`)).toMatchObject({
      display: 'grid',
      'grid-template-columns': 'minmax(0, 1fr) auto auto auto',
      gap: '8px',
      padding: '8px 12px 8px 16px',
    });
    expect(scssDeclarations(rules, `${NARROW} .${c.root}`)['grid-template-areas']).toBe(
      "'field field field close' 'status advanced prev next'",
    );
  });

  it('на 375 длинное состояние переносится и не растягивает колонку', () => {
    expect(scssDeclarations(rules, `${NARROW} .${c.status}`)).toStrictEqual({
      'grid-area': 'status',
      'min-width': '0',
      'white-space': 'normal',
    });
  });

  it('пустое состояние не занимает места: гасит зазор строки', () => {
    expect(scssDeclarations(rules, `.${c.status}:empty`)).toStrictEqual({
      'margin-right': '-8px',
    });
  });

  it('на 375 поле 40 (через SearchField), кнопки 40, предела ширины нет', () => {
    expect(scssDeclarations(rules, `${NARROW} .${c.nav}`)).toStrictEqual({
      width: '40px',
      height: '40px',
    });
    expect(scssDeclarations(rules, `${NARROW} .${c.field}`)).toMatchObject({
      'grid-area': 'field',
      'max-width': 'none',
    });
  });
});
