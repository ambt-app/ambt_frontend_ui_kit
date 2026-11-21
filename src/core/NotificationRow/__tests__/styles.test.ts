import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { notificationRowClassNames as c } from '../classNames';

const rules = readScssRules('src/core/NotificationRow/styles.scss');

/** Литералы K-15 из `NotifPanel` (NF-11): jsdom стилей не применяет. */
describe('NotificationRow styles', () => {
  it('держит поля 12 18 (на ≤ 767 — 12 16), зазор 12 и линию снизу', () => {
    expect(scssDeclarations(rules, `.${c.root}`)).toMatchObject({
      gap: '12px',
      padding: '12px 18px',
      'border-bottom': 'var(--bw) solid var(--line)',
    });
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${c.root}`)).toStrictEqual({
      padding: '12px 16px',
    });
  });

  it('наводится подложкой --s2, фокус — кольцо внутрь', () => {
    expect(scssDeclarations(rules, `.${c.root}:hover`)).toStrictEqual({ background: 'var(--s2)' });
    expect(scssDeclarations(rules, `.${c.root}:focus-visible`)).toStrictEqual({
      outline: '2px solid var(--accent)',
      'outline-offset': '-2px',
    });
  });

  it('набирает первую строку 13 / 1.45, непрочитанную — 500', () => {
    expect(scssDeclarations(rules, `.${c.title}`)).toMatchObject({
      'font-size': '13px',
      'font-weight': '400',
      'line-height': '1.45',
    });
    expect(scssDeclarations(rules, `.${c.unread} .${c.title}`)).toStrictEqual({
      'font-weight': '500',
    });
  });

  it('рисует плашку «Системы» 32 на --s2 с рамкой и значком 18', () => {
    expect(scssDeclarations(rules, `.${c.system}`)).toMatchObject({
      width: '32px',
      height: '32px',
      border: 'var(--bw) solid var(--line)',
      background: 'var(--s2)',
    });
    expect(scssDeclarations(rules, `.${c.system} > svg`)).toStrictEqual({
      width: '18px',
      height: '18px',
    });
  });

  it('режет отрывок до двух строк --sub; с чипами — межстрочный 1.6', () => {
    expect(scssDeclarations(rules, `.${c.quote}`)).toMatchObject({
      color: 'var(--sub)',
      'font-size': '12.5px',
      'line-height': '1.45',
      '-webkit-line-clamp': '2',
    });
    expect(scssDeclarations(rules, `.${c.quoteRich}`)).toStrictEqual({ 'line-height': '1.6' });
  });

  it('ставит ключ моно 12 --accT, время моно 11 --sub и точку 8 --accent', () => {
    expect(scssDeclarations(rules, `.${c.key}`)).toMatchObject({
      color: 'var(--accT)',
      'font-family': 'var(--fm)',
      'font-size': '12px',
    });
    expect(scssDeclarations(rules, `.${c.time}`)).toMatchObject({
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '11px',
    });
    expect(scssDeclarations(rules, `.${c.dot}`)).toStrictEqual({
      width: '8px',
      height: '8px',
      'border-radius': 'var(--rr)',
      background: 'var(--accent)',
    });
  });

  it.each<[string, string]>([
    [c.typeStory, 'var(--ok)'],
    [c.typeBug, 'var(--err)'],
    [c.typeEpic, 'var(--accT)'],
  ])('%s красит иконку типа в %s', (type, color) => {
    expect(scssDeclarations(rules, `.${type}`)).toStrictEqual({ color });
  });
});
