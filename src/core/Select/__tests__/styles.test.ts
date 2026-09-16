import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { selectClassNames } from '../classNames';

const rules = readScssRules('src/core/Select/styles.scss');

/**
 * Тон и гарнитура подписи пункта из прототипа (ADR-032): число и краска в
 * `styles.scss` предъявлены в прототипе, и откат обязан ронять тест — jsdom
 * стилей не применяет, и больше этот литерал не охраняет никто.
 */
describe('Select option label styles', () => {
  // «Не назначен» (прототип :2646) и «Без метки» (:2652) — fg: var(--sub).
  it('muted красит подпись --sub и ничего больше', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.optionLabelMuted}`)).toStrictEqual({
      color: 'var(--sub)',
    });
  });

  // «Создать метку «…»» (:2651) — fg: var(--accT).
  it('accent красит подпись --accT и ничего больше', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.optionLabelAccent}`)).toStrictEqual({
      color: 'var(--accT)',
    });
  });

  // Пункт метки (:2650) — ff: var(--fm). Кегля в правиле нет: он остаётся кеглем пункта.
  it('mono ставит подписи --fm и не трогает кегль', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.optionLabelMono}`)).toStrictEqual({
      'font-family': 'var(--fm)',
    });
  });

  // Кегль пункта встроенного списка — 13px (:1151), у моно-подписи тоже.
  it('подпись встроенного пункта остаётся 13px', () => {
    expect(
      scssDeclarations(rules, `.${selectClassNames.embedded} .${selectClassNames.optionLabel}`),
    ).toMatchObject({ 'font-size': '13px' });
  });

  // Страж: тон и моно — только у подписи. Пункт держит --ink и --fb, мета —
  // свои --sub и моно 10.5 (:1154); подложки текущего и наведения — не их забота.
  it('модификаторы подписи не задевают пункт и мету', () => {
    expect(
      rules.filter((rule) => rule.selector.includes('option-label--')).map((rule) => rule.selector),
    ).toEqual([
      `.${selectClassNames.optionLabelMuted}`,
      `.${selectClassNames.optionLabelAccent}`,
      `.${selectClassNames.optionLabelMono}`,
    ]);
    expect(scssDeclarations(rules, `.${selectClassNames.option}`)).toMatchObject({
      color: 'var(--ink)',
      'font-family': 'var(--fb)',
    });
    expect(scssDeclarations(rules, `.${selectClassNames.optionMeta}`)).toMatchObject({
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '10.5px',
    });
  });
});

describe('Select focus and error styles', () => {
  // Та же рамка, что у `Input`; у селекта прототипа — C8 :1840.
  it('обводит поле в фокусе и с открытым списком рамкой --accT', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.field}:focus-within`)).toStrictEqual({
      'border-color': 'var(--accT)',
    });
    expect(
      scssDeclarations(rules, `.${selectClassNames.open} .${selectClassNames.field}`),
    ).toStrictEqual({ 'border-color': 'var(--accT)' });
  });

  // Ошибка поля — 12.5px, как у `Input` (В-13), без полей `<p>` браузера.
  it('набирает ошибку 12.5px --err без полей браузера', () => {
    expect(scssDeclarations(rules, `.${selectClassNames.errorMessage}`)).toStrictEqual({
      margin: '0',
      'font-family': 'var(--fb)',
      'font-size': '12.5px',
      'line-height': '1.4',
      color: 'var(--err)',
    });
  });
});
