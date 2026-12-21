import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { avatarClassNames } from '../classNames';

const rules = readScssRules('src/core/Avatar/styles.scss');

/**
 * Лестница плашки из прототипа (ADR-032): число в `styles.scss` предъявлено в
 * прототипе, и откат любого из них обязан ронять тест — jsdom стилей не
 * применяет, и больше этот литерал не охраняет никто.
 */
describe('Avatar styles', () => {
  // Живые экраны: карточка канбана (прототип :492) и пункт исполнителя в
  // поповере карточки (:1152). 8px листов дизайн-системы (:1487–:1563) отклонено.
  it('плашка 20 набирает инициалы 9px', () => {
    expect(scssDeclarations(rules, `.${avatarClassNames.size20}`)).toStrictEqual({
      width: '20px',
      height: '20px',
      'font-size': '9px',
    });
  });

  // Страж: 9 у стороны 20 — единственное правило её кегля, без ступени-модификатора.
  it('у плашки 20 нет второго правила кегля', () => {
    const sizeRules = rules.filter((rule) => rule.selector.includes(avatarClassNames.size20));

    expect(sizeRules.map((rule) => rule.selector)).toEqual([`.${avatarClassNames.size20}`]);
  });

  // Остальные ступени решение не трогает.
  it.each<[string, string, string]>([
    // ADR-086, NF-25: шапка группы по исполнителю.
    [avatarClassNames.size22, '22px', '9px'],
    [avatarClassNames.size24, '24px', '9px'],
    // K-14 и K-13 в проекте Claude Design: плашка 26, инициалы 9px.
    [avatarClassNames.size26, '26px', '9px'],
    [avatarClassNames.size28, '28px', '9.5px'],
    [avatarClassNames.size30, '30px', '10px'],
    // K-15: актёр в строке уведомления — 32, инициалы 10.5px.
    [avatarClassNames.size32, '32px', '10.5px'],
    // AMBT-653: пустое ЛС, кадр emptyDm «ChatFeed» — 48, инициалы 14px.
    [avatarClassNames.size48, '48px', '14px'],
    [avatarClassNames.size64, '64px', '22px'],
    [avatarClassNames.size76, '76px', '26px'],
  ])('%s — сторона %s, кегль %s', (className, side, fontSize) => {
    expect(scssDeclarations(rules, `.${className}`)).toMatchObject({
      width: side,
      height: side,
      'font-size': fontSize,
    });
  });

  // Кадр emptyDm держит 48 в малом семействе: радиус --rb (из базы) и вес 600, без
  // display-гарнитуры. Правило 48 их не переопределяет, и в крупную группу оно не входит.
  it('плашка 48 не уходит в крупное семейство', () => {
    expect(scssDeclarations(rules, `.${avatarClassNames.size48}`)).toStrictEqual({
      width: '48px',
      height: '48px',
      'font-size': '14px',
    });
    const large = rules.filter((rule) => rule.selector.includes(avatarClassNames.size64));
    expect(large.some((rule) => rule.selector.includes(avatarClassNames.size48))).toBe(false);
    expect(scssDeclarations(rules, `.${avatarClassNames.root}`)).toMatchObject({
      'border-radius': 'var(--rb)',
      'font-weight': '600',
    });
  });

  // K-46: ступень 40, заглушка «бывший», фото на всю плашку.
  it('держит ступень 40, заглушку бывшего участника и фото по K-46', () => {
    expect(scssDeclarations(rules, `.${avatarClassNames.size40}`)).toMatchObject({
      'border-radius': 'var(--rc)',
      width: '40px',
      height: '40px',
      'font-size': '14px',
    });
    expect(scssDeclarations(rules, `.${avatarClassNames.former}`)).toMatchObject({
      border: 'var(--bw) solid var(--line)',
      background: 'var(--s2)',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${avatarClassNames.former} > svg`)).toStrictEqual({
      width: '40%',
      height: '40%',
    });
    expect(scssDeclarations(rules, `.${avatarClassNames.image}`)).toMatchObject({
      width: '100%',
      height: '100%',
      'object-fit': 'cover',
    });
  });
});
