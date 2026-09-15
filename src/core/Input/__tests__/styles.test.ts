import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { inputClassNames } from '../classNames';

const rules = readScssRules('src/core/Input/styles.scss');

/**
 * Литералы поля из прототипа (ADR-032). jsdom стилей не применяет, поэтому
 * охраняем исходник: откат числа обязан ронять тест.
 */
describe('Input hint styles', () => {
  // «Ключ станет префиксом задач…» (:1270), «Только A–Z и цифры…» (:1752): 12px
  // --sub; 8px от поля (:1269) и от ошибки (:1755) — зазор корня 6 плюс 2.
  it('набирает подсказку 12px --sub в 8px под полем', () => {
    expect(scssDeclarations(rules, `.${inputClassNames.hint}`)).toStrictEqual({
      margin: '2px 0 0',
      'font-family': 'var(--fb)',
      'font-size': '12px',
      'line-height': '1.4',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${inputClassNames.root}`)).toMatchObject({ gap: '6px' });
  });
});
