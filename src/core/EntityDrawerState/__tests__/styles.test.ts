import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { entityDrawerStateClassNames as cls } from '../classNames';

const rules = readScssRules('src/core/EntityDrawerState/styles.scss');

/** Состояние в панели flush (K-43, EntityDrawer). jsdom стилей не применяет. */
describe('EntityDrawerState styles', () => {
  it('прокручивает тело под шапкой с «Закрыть» в высоту панели', () => {
    expect(scssDeclarations(rules, `.${cls.root}`)).toMatchObject({
      height: '100%',
      'min-height': '0',
    });
    expect(scssDeclarations(rules, `.${cls.head}`)).toMatchObject({
      flex: 'none',
      padding: '26px 30px 0',
    });
    expect(scssDeclarations(rules, `.${cls.body}`)).toMatchObject({
      flex: '1 1 auto',
      'min-height': '0',
      padding: '20px 30px 24px',
      'overflow-y': 'auto',
      'overscroll-behavior': 'contain',
    });
  });

  it('рисует панель по K-43: --surface, рамка, радиус --rc, поля 48 24', () => {
    expect(scssDeclarations(rules, `.${cls.panel}`)).toMatchObject({
      padding: '48px 24px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rc)',
      background: 'var(--surface)',
    });
    expect(scssDeclarations(rules, `.${cls.icon}`)).toMatchObject({
      width: '24px',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${cls.title}`)).toMatchObject({
      'font-size': '14px',
      'font-weight': '600',
    });
    expect(scssDeclarations(rules, `.${cls.text}`)).toMatchObject({
      'font-size': '13px',
      color: 'var(--sub)',
    });
  });

  it('на 375 сжимает поля и даёт «Закрыть» цель 44', () => {
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${cls.head}`)).toStrictEqual({
      padding: '16px 16px 0',
    });
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${cls.close}`)).toStrictEqual({
      'min-height': '44px',
    });
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${cls.body}`)).toStrictEqual({
      padding: '16px 16px 24px',
    });
  });
});
