import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { textareaClassNames } from '../classNames';

const rules = readScssRules('src/core/Textarea/styles.scss');

/**
 * Литералы поля из прототипа (ADR-032). jsdom стилей не применяет, поэтому
 * охраняем исходник: откат числа обязан ронять тест.
 */
describe('Textarea hint styles', () => {
  // Роль общая с `Input` (:1270, :1752, :1756): 12px --sub, 8px под полем.
  it('набирает подсказку 12px --sub в 8px под полем', () => {
    expect(scssDeclarations(rules, `.${textareaClassNames.hint}`)).toStrictEqual({
      margin: '2px 0 0',
      'font-family': 'var(--fb)',
      'font-size': '12px',
      'line-height': '1.4',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${textareaClassNames.root}`)).toMatchObject({ gap: '6px' });
  });
});
