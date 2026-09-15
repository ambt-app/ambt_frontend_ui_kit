import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { inputClassNames } from '../classNames';

const rules = readScssRules('src/core/Input/styles.scss');

/**
 * Литералы поля из прототипа (ADR-032). jsdom стилей не применяет, поэтому
 * охраняем исходник: откат числа обязан ронять тест.
 */
describe('Input hint styles', () => {
  // «Ключ станет префиксом задач…» (:1271), «Только A–Z и цифры…» (:1753): 12px
  // --sub; 8px от поля (:1270) и от ошибки (:1756) — зазор корня 6 плюс 2.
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

describe('Input focus and error styles', () => {
  // 14 из 17 полей прототипа (`style-focus`, :1236, :1268, :1284, :1373 …).
  it('обводит поле в фокусе рамкой --accT', () => {
    expect(scssDeclarations(rules, `.${inputClassNames.field}:focus-within`)).toStrictEqual({
      'border-color': 'var(--accT)',
    });
    expect(
      scssDeclarations(
        rules,
        `.${inputClassNames.underline} .${inputClassNames.field}:focus-within`,
      ),
    ).toStrictEqual({ 'border-bottom-color': 'var(--accT)' });
  });

  // Пять ошибок полей прототипа (:1375, :1741, :1751, :1756, :1833) — 12.5px в 6px
  // под полем: зазор корня, без полей `<p>` браузера.
  it('набирает ошибку 12.5px --err вплотную к зазору корня', () => {
    expect(scssDeclarations(rules, `.${inputClassNames.errorMessage}`)).toStrictEqual({
      margin: '0',
      'font-family': 'var(--fb)',
      'font-size': '12.5px',
      'line-height': '1.4',
      color: 'var(--err)',
    });
  });
});
