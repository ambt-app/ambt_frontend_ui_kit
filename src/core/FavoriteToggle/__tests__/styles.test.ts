import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations, scssRuleIndex } from '../../../../test/scssRules';
import { favoriteToggleClassNames as c } from '../classNames';

const rules = readScssRules('src/core/FavoriteToggle/styles.scss');
const FINE_HOVER = '@media (hover: hover) and (pointer: fine) and (min-width: 768px)';
const NARROW = '@media (max-width: 767px)';

/** Литералы NF-23 из `BoardsScreen`, `BoardHeader`, `TaskDrawer`: jsdom стилей не применяет. */
describe('FavoriteToggle styles', () => {
  it('карточка — 28 без рамки, --sub, значок 18, кольцо внутрь', () => {
    expect(scssDeclarations(rules, `.${c.root}`)).toMatchObject({
      width: '28px',
      height: '28px',
      border: '0',
      'border-radius': 'var(--rb)',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${c.root} > svg`)).toStrictEqual({
      width: '18px',
      height: '18px',
    });
    expect(scssDeclarations(rules, `.${c.root}:focus-visible`)).toStrictEqual({
      outline: '2px solid var(--accent)',
      'outline-offset': '-2px',
    });
  });

  it('менеджер фильтров — 32 со значком 18 базового правила', () => {
    expect(scssDeclarations(rules, `.${c.ghostList}`)).toStrictEqual({
      width: '32px',
      height: '32px',
    });
  });

  it('цель 44 и --accT отмеченной побеждают порядком: стоят после видов', () => {
    for (const variant of [c.ghostList, c.ghost, c.outline]) {
      expect(scssRuleIndex(rules, `${NARROW} .${c.root}`)).toBeGreaterThan(
        scssRuleIndex(rules, `.${variant}`),
      );
    }
    expect(scssRuleIndex(rules, `.${c.pressed}`)).toBeGreaterThan(
      scssRuleIndex(rules, `.${c.outline}`),
    );
  });

  it('шапка доски — 32 и значок 20', () => {
    expect(scssDeclarations(rules, `.${c.ghost}`)).toStrictEqual({ width: '32px', height: '32px' });
    expect(scssDeclarations(rules, `.${c.ghost} > svg`)).toStrictEqual({
      width: '20px',
      height: '20px',
    });
  });

  it('шторка — 30 в рамке --line, --ink, значок 16, кольцо снаружи', () => {
    expect(scssDeclarations(rules, `.${c.outline}`)).toStrictEqual({
      width: '30px',
      height: '30px',
      border: 'var(--bw) solid var(--line)',
      color: 'var(--ink)',
    });
    expect(scssDeclarations(rules, `.${c.outline} > svg`)).toStrictEqual({
      width: '16px',
      height: '16px',
    });
    expect(scssDeclarations(rules, `.${c.outline}:focus-visible`)).toStrictEqual({
      'outline-offset': '2px',
    });
  });

  it('отмеченная — --accT; на узком — цель 44', () => {
    expect(scssDeclarations(rules, `.${c.pressed}`)).toStrictEqual({ color: 'var(--accT)' });
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${c.root}`)).toStrictEqual({
      width: '44px',
      height: '44px',
    });
  });

  it('reveal прячет неотмеченную только при точном указателе от 768; наведение на хозяина и свой фокус проявляют', () => {
    expect(scssDeclarations(rules, `${FINE_HOVER} .${c.reveal}`)).toStrictEqual({
      color: 'transparent',
    });
    for (const selector of [`.${c.revealHost}:hover .${c.reveal}`, `.${c.reveal}:focus-visible`]) {
      expect(scssDeclarations(rules, `${FINE_HOVER} ${selector}`)).toStrictEqual({
        color: 'var(--sub)',
      });
    }
    // Фокус внутри карточки звезду не проявляет (кадр NF-23.5, довод `Card`).
    expect(rules.some((rule) => rule.selector.includes(':focus-within'))).toBe(false);
  });
});
