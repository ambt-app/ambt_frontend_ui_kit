import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { messageChipClassNames } from '../classNames';

const rules = readScssRules('src/core/MessageChip/styles.scss');

/** Чип сообщения чата (K-63, MessageChip). jsdom стилей не применяет. */
describe('MessageChip styles', () => {
  it('ставит чип в строку текста как K-38: поля 3/8/3/6, рамка --line, подложка --s2', () => {
    expect(scssDeclarations(rules, `.${messageChipClassNames.root}`)).toMatchObject({
      display: 'inline-flex',
      gap: '6px',
      padding: '3px 8px 3px 6px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rb)',
      background: 'var(--s2)',
      'font-size': '13px',
      'vertical-align': '-5px',
      margin: '1px 2px',
    });
  });

  it('обводит ссылку --ink при наведении, фокус — --accent, недоступные пунктирны', () => {
    expect(scssDeclarations(rules, `a.${messageChipClassNames.root}:hover`)).toStrictEqual({
      'border-color': 'var(--ink)',
    });
    expect(scssDeclarations(rules, `.${messageChipClassNames.root}:focus-visible`)).toMatchObject({
      outline: '2px solid var(--accent)',
    });
    expect(scssDeclarations(rules, `.${messageChipClassNames.off}`)).toStrictEqual({
      'border-style': 'dashed',
      background: 'transparent',
    });
  });

  it('набирает иконку 13 --sub, автора 600 и режет текст на 220 (375 — 120)', () => {
    expect(scssDeclarations(rules, `.${messageChipClassNames.icon}`)).toMatchObject({
      width: '13px',
      height: '13px',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${messageChipClassNames.author}`)).toMatchObject({
      'font-weight': '600',
    });
    expect(scssDeclarations(rules, `.${messageChipClassNames.text}`)).toMatchObject({
      'max-width': '220px',
      'text-overflow': 'ellipsis',
    });
    expect(
      scssDeclarations(rules, `@media (max-width: 767px) .${messageChipClassNames.text}`),
    ).toStrictEqual({ 'max-width': '120px' });
    expect(scssDeclarations(rules, `.${messageChipClassNames.note}`)).toMatchObject({
      color: 'var(--sub)',
      'font-size': '12px',
    });
  });
});
