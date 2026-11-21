import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { tabsClassNames } from '../classNames';

const rules = readScssRules('src/core/Tabs/styles.scss');

const container = scssDeclarations(rules, `.${tabsClassNames.segmented}`);
const segment = scssDeclarations(rules, `.${tabsClassNames.segmented} > .${tabsClassNames.tab}`);
const activeSegment = scssDeclarations(
  rules,
  `.${tabsClassNames.segmented} > .${tabsClassNames.tabActive}`,
);

/**
 * Геометрия сегментного переключателя — по прототипу (переключатель архива,
 * :322 контейнер, :324 сегмент). jsdom стилей не применяет, поэтому охраняем
 * литералы исходника: откат числа иначе оставил бы CI зелёным.
 */
describe('Tabs segmented styles', () => {
  it('разводит сегменты зазором 2px (прототип :322)', () => {
    expect(container.gap).toBe('2px');
  });

  it('скругляет контейнер по --rb (прототип :322)', () => {
    expect(container['border-radius']).toBe('var(--rb)');
  });

  it('даёт сегменту поля 6px 12px (прототип :324)', () => {
    expect(segment.padding).toBe('6px 12px');
  });

  it('сужает трекинг сегмента до 0.08em (прототип :324)', () => {
    expect(segment['letter-spacing']).toBe('0.08em');
  });

  // Стражи решений владельца от 11.09.2026: облик активного сегмента — китовый,
  // а трекинг подчёркнутого ряда правка сегмента задевать не должна.
  it('оставляет активному сегменту облик кита', () => {
    expect(activeSegment).toStrictEqual({
      background: 'var(--surface)',
      'box-shadow': 'var(--shS)',
      color: 'var(--ink)',
    });
  });

  it('не трогает трекинг базового пункта', () => {
    expect(scssDeclarations(rules, `.${tabsClassNames.tab}`)['letter-spacing']).toBe('0.1em');
    expect(
      scssDeclarations(rules, `.${tabsClassNames.underline} > .${tabsClassNames.tab}`)[
        'letter-spacing'
      ],
    ).toBeUndefined();
  });
});

// NF-11.1…11.4: «Непрочитанные · Все» обычным шрифтом.
describe('Tabs segmented-plain styles', () => {
  const plain = `.${tabsClassNames.segmentedPlain}`;

  it('набирает сегмент 12.5 основной гарнитурой без капса, поля 5 10', () => {
    expect(scssDeclarations(rules, `${plain} > .${tabsClassNames.tab}`)).toStrictEqual({
      padding: '5px 10px',
      'font-family': 'var(--fb)',
      'font-size': '12.5px',
      'letter-spacing': 'normal',
      'text-transform': 'none',
    });
  });

  it('выделяет выбранный весом 600, на ≤ 767 поля 10 14', () => {
    expect(scssDeclarations(rules, `${plain} > .${tabsClassNames.tabActive}`)).toStrictEqual({
      'font-weight': '600',
    });
    expect(
      scssDeclarations(rules, `@media (max-width: 767px) ${plain} > .${tabsClassNames.tab}`),
    ).toStrictEqual({ padding: '10px 14px' });
  });
});
