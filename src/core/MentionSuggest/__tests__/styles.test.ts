import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { mentionSuggestClassNames } from '../classNames';

const rules = readScssRules('src/core/MentionSuggest/styles.scss');

/**
 * Числа K-14 из проекта Claude Design: jsdom стилей не применяет, и без этих
 * проверок откат литерала в `styles.scss` оставлял бы CI зелёным.
 */
describe('MentionSuggest styles', () => {
  // Поверхность кадра K-14: поля 6, --sfDD, размытие --bf, рамка, радиус, тень.
  it('draws the surface of the frame', () => {
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.root}`)).toMatchObject({
      position: 'fixed',
      inset: 'auto',
      margin: '0',
      padding: '6px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rc)',
      background: 'var(--sfDD)',
      'box-shadow': 'var(--sh)',
      'backdrop-filter': 'var(--bf)',
      'overflow-y': 'auto',
    });
  });

  // Строка: зазор 10, поля 6 и 10, высота от 32; на 375 — 44 (NF-07.5).
  it('sizes the row for the pointer and for the finger', () => {
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.option}`)).toMatchObject({
      gap: '10px',
      'min-height': '32px',
      padding: '6px 10px',
      'border-radius': 'var(--ri)',
    });
    expect(
      scssDeclarations(
        rules,
        `.${mentionSuggestClassNames.rootSheet} .${mentionSuggestClassNames.option}`,
      ),
    ).toStrictEqual({ 'min-height': '44px' });
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.optionActive}`)).toStrictEqual({
      background: 'var(--s2)',
    });
  });

  // Имя 13/500, почта моно 11.5 --sub одной строкой.
  it('sets the name and the e-mail of the frame', () => {
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.label}`)).toStrictEqual({
      'font-size': '13px',
      'font-weight': '500',
    });
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.hint}`)).toMatchObject({
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '11.5px',
      'white-space': 'nowrap',
      'text-overflow': 'ellipsis',
    });
  });

  // NF-07.16 / 07.17: поля 10, 12.5 с межстрочным 1.45, --sub.
  it('sets the status line of the frame', () => {
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.status}`)).toMatchObject({
      padding: '10px',
      color: 'var(--sub)',
      'font-size': '12.5px',
      'line-height': '1.45',
    });
  });

  // AMBT-537: лист упоминаний на 375 лежит над текстом правки — подложка непрозрачная, как у меню «/».
  it('paints the docked sheet with the opaque sheet token, not the translucent overlay one', () => {
    expect(scssDeclarations(rules, '.ambt-mention--docked').background).toBe('var(--sheet)');
  });
});
