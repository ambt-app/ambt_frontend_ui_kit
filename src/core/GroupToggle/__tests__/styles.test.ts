import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { groupToggleClassNames as c } from '../classNames';

const rules = readScssRules('src/core/GroupToggle/styles.scss');

/** Литералы NF-25 из `TableScreen` (строки группы таблицы и карточек). */
describe('GroupToggle styles', () => {
  it('в таблице — 32, поля 0 8 0 4, без подложки, 13 / 600', () => {
    expect(scssDeclarations(rules, `.${c.root}`)).toMatchObject({
      gap: '8px',
      'font-weight': '600',
    });
    expect(scssDeclarations(rules, `.${c.table}`)).toStrictEqual({
      'min-height': '32px',
      padding: '0 8px 0 4px',
      border: '0',
      'border-radius': 'var(--rb)',
      background: 'transparent',
      'font-size': '13px',
    });
  });

  it('над карточками — во всю ширину, 44, --s2 в рамке, 14', () => {
    expect(scssDeclarations(rules, `.${c.card}`)).toStrictEqual({
      display: 'flex',
      width: '100%',
      'min-height': '44px',
      padding: '0 10px 0 6px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--ri)',
      background: 'var(--s2)',
      'font-size': '14px',
    });
  });

  it('шеврон 16 --sub, у свёрнутой повёрнут на −90°', () => {
    expect(scssDeclarations(rules, `.${c.chevron}`)).toMatchObject({
      width: '16px',
      height: '16px',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${c.collapsed} .${c.chevron}`)).toStrictEqual({
      transform: 'rotate(-90deg)',
    });
  });

  it('точка 8: --sub, --accent, --ok', () => {
    expect(scssDeclarations(rules, `.${c.dot}`)).toMatchObject({
      width: '8px',
      height: '8px',
      margin: '0 3px',
    });
    expect(scssDeclarations(rules, `.${c.dotTodo}`)).toStrictEqual({ background: 'var(--sub)' });
    expect(scssDeclarations(rules, `.${c.dotProgress}`)).toStrictEqual({
      background: 'var(--accent)',
    });
    expect(scssDeclarations(rules, `.${c.dotDone}`)).toStrictEqual({ background: 'var(--ok)' });
  });

  it('«Показать ещё» — моно-капс 11 --sub, 32 и поля 0 12; над карточками 44', () => {
    expect(scssDeclarations(rules, `.${c.more}`)).toMatchObject({
      'min-height': '32px',
      padding: '0 12px',
      border: '0',
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '11px',
      'letter-spacing': '0.06em',
      'text-transform': 'uppercase',
    });
    expect(scssDeclarations(rules, `.${c.moreCard}`)).toStrictEqual({ 'min-height': '44px' });
  });

  it('«вы» — моно 10.5 в пунктире, число — моно 11.5 (над карточками 12)', () => {
    expect(scssDeclarations(rules, `.${c.tag}`)).toMatchObject({
      border: 'var(--bw) dashed var(--line)',
      'font-family': 'var(--fm)',
      'font-size': '10.5px',
    });
    expect(scssDeclarations(rules, `.${c.count}`)).toMatchObject({
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '11.5px',
    });
    expect(scssDeclarations(rules, `.${c.card} .${c.count}`)).toStrictEqual({
      'font-size': '12px',
    });
  });
});
