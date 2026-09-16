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

/**
 * Плашки в форме модалки: предупреждение — предел колонок (:1854), ошибка —
 * отказ сохранения (:1746), конфликт версий (:1780), понижение себя (:1798).
 */
describe.each([
  ['warning', 'var(--warn)', '10px', { 'font-family': 'var(--fm)', 'font-size': '11px' }],
  ['danger', 'var(--err)', '8px', { 'font-size': '12px' }],
] as const)('Banner %s styles', (tone, color, gap, glyph) => {
  const root = `.${bannerClassNames[tone]}`;

  it('кладёт плашку на --s2 с рамкой тона со всех сторон', () => {
    expect(scssDeclarations(rules, root)).toStrictEqual({
      gap,
      'align-items': 'flex-start',
      padding: '10px 12px',
      border: `var(--bw) solid ${color}`,
      'border-radius': 'var(--ri)',
      background: 'var(--s2)',
    });
  });

  it('набирает глиф «!» краской тона без отступа сверху', () => {
    expect(scssDeclarations(rules, `${root} .${bannerClassNames.icon}`)).toStrictEqual({
      'margin-top': '0',
      color,
      ...glyph,
      'line-height': 'normal',
    });
  });

  it('набирает текст 12.5px --sub', () => {
    expect(scssDeclarations(rules, `${root} .${bannerClassNames.description}`)).toStrictEqual({
      color: 'var(--sub)',
      'font-size': '12.5px',
      'line-height': 'normal',
    });
  });
});
