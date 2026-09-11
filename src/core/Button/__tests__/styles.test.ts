import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations, scssRuleIndex } from '../../../../test/scssRules';
import { buttonClassNames } from '../classNames';

const rules = readScssRules('src/core/Button/styles.scss');

const linkSelector = `.${buttonClassNames.link}`;
const link = scssDeclarations(rules, linkSelector);

/**
 * Рецепт текстовой кнопки прототипа (17 вхождений: «Восстановить» :354,
 * «Показать ещё» :401, «Отозвать» :953 и т. д.). jsdom стилей не применяет,
 * поэтому охраняем литералы исходника.
 */
describe('Button link styles', () => {
  it('набирает ссылку моно 11px капсом с трекингом 0.06em', () => {
    expect(link).toMatchObject({
      'font-family': 'var(--fm)',
      'font-size': '11px',
      'letter-spacing': '0.06em',
      'text-transform': 'uppercase',
    });
  });

  // В прототипе веса у ссылок нет (вес браузера, 400), и так же набраны
  // локальные ссылки профиля: базовые 600 кнопки кита сделали бы её жирнее.
  it('набирает ссылку весом 400, а не базовыми 600 кнопки', () => {
    expect(link).toMatchObject({ 'font-weight': '400' });
  });

  it('снимает со ссылки подложку, рамку и поля', () => {
    expect(link).toMatchObject({
      background: 'transparent',
      border: 'none',
      padding: '0',
    });
  });

  it.each<[keyof typeof buttonClassNames, string]>([
    ['toneAccent', 'var(--accT)'],
    ['toneMuted', 'var(--sub)'],
    ['toneDanger', 'var(--err)'],
  ])('красит %s в %s', (tone, color) => {
    expect(scssDeclarations(rules, `${linkSelector}.${buttonClassNames[tone]}`)).toStrictEqual({
      color,
    });
  });

  // Размеры задают кегль и поля той же специфичностью: ссылка, склеенная раньше
  // них, получила бы 12px и поля `--small` вместо своих.
  it('стоит после размеров и перебивает их кегль и поля', () => {
    const at = scssRuleIndex(rules, linkSelector);

    expect(at).toBeGreaterThan(scssRuleIndex(rules, `.${buttonClassNames.small}`));
    expect(at).toBeGreaterThan(scssRuleIndex(rules, `.${buttonClassNames.large}`));
  });
});
