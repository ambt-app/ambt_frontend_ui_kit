import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { textClassNames } from '../classNames';
import type { TextVariant } from '../model/types';

const rules = readScssRules('src/core/Text/styles.scss');

/**
 * Ступени из прототипа (ADR-032, решение 1): число в `styles.scss` предъявлено
 * в прототипе, и откат любого из них обязан ронять тест, а не проходить молча —
 * jsdom стилей не применяет, и больше этот литерал не охраняет никто.
 */
describe('Text styles', () => {
  it.each<[TextVariant, string, string]>([
    ['body-title-medium', '16px', '500'],
    ['body-title-accent', '16px', '600'],
    ['body-item-medium', '13.5px', '500'],
    ['body-caption', '11.5px', '400'],
  ])('%s набран %s/%s на --fb с интерлиньяжем 1.4', (variant, size, weight) => {
    expect(scssDeclarations(rules, `.${textClassNames[variant]}`)).toStrictEqual({
      'font-family': 'var(--fb)',
      'font-size': size,
      'font-weight': weight,
      'line-height': '1.4',
    });
  });

  // Моно-капс 10.5 — пометка «не сохранено» (прототип :1135) и имя колонки
  // (:285). Краски в правиле нет намеренно: её задаёт потребитель.
  it('mono-caps набран моно 10.5/400 капсом с трекингом 0.06em и без краски', () => {
    expect(scssDeclarations(rules, `.${textClassNames['mono-caps']}`)).toStrictEqual({
      'font-family': 'var(--fm)',
      'font-size': '10.5px',
      'font-weight': '400',
      'letter-spacing': '0.06em',
      'line-height': '1.4',
      'text-transform': 'uppercase',
    });
  });

  // Страж: новые ступени добавлены рядом, а не поверх. `body-medium` — публичный
  // контракт, и 13.5 на его месте молча сдвинуло бы всех нынешних потребителей.
  it('body-medium остаётся 13/500', () => {
    expect(scssDeclarations(rules, `.${textClassNames['body-medium']}`)).toMatchObject({
      'font-size': '13px',
      'font-weight': '500',
    });
  });
});
