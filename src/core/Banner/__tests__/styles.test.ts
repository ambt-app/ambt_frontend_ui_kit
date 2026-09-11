import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { bannerClassNames } from '../classNames';

const rules = readScssRules('src/core/Banner/styles.scss');

/**
 * Нейтральная плашка — срок хранения архива (прототип :328–:330). jsdom стилей
 * не применяет, поэтому охраняем литералы исходника.
 */
describe('Banner neutral styles', () => {
  it('кладёт плашку на --s2 с рамкой --line со всех сторон (прототип :328)', () => {
    expect(scssDeclarations(rules, `.${bannerClassNames.neutral}`)).toStrictEqual({
      gap: '10px',
      'align-items': 'flex-start',
      padding: '12px 16px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rc)',
      background: 'var(--s2)',
    });
  });

  it('набирает описание 12.5/1.5 цветом --sub (прототип :330)', () => {
    expect(
      scssDeclarations(rules, `.${bannerClassNames.neutral} .${bannerClassNames.description}`),
    ).toStrictEqual({
      color: 'var(--sub)',
      'font-size': '12.5px',
      'line-height': '1.5',
    });
  });
});
