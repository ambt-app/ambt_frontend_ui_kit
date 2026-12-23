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

  // CH-8.1.1 (AMBT-695, K7b): заголовок группы — как у MemberPicker: поля 8 10 4, Geologica 10.5, .1em.
  it('sets the caption of a group', () => {
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.group}`)).toMatchObject({
      padding: '8px 10px 4px',
      color: 'var(--sub)',
      'font-family': 'var(--fl)',
      'font-size': '10.5px',
      'font-weight': 'var(--flw)',
      'letter-spacing': '0.1em',
      'text-transform': 'uppercase',
    });
  });

  // CH-8.1.1: плашка отдела и @канал 26 на --s2 в рамке, значок --sub; вторая строка 12/1.4 --sub.
  it('sets the plate and the description of a department and of @channel', () => {
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.plate}`)).toMatchObject({
      width: '26px',
      height: '26px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rb)',
      background: 'var(--s2)',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.description}`)).toMatchObject({
      color: 'var(--sub)',
      'font-size': '12px',
      'line-height': '1.4',
    });
    // На листе редактора плашка 28, как у лица.
    expect(
      scssDeclarations(rules, `.ambt-mention--docked .${mentionSuggestClassNames.plate}`),
    ).toStrictEqual({ width: '28px', height: '28px' });
  });

  // CH-8.1.1: строка клавиш — линия сверху, поля 8 10 4, моно 10.5 --sub.
  it('sets the keys line', () => {
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.keys}`)).toMatchObject({
      'margin-top': '4px',
      padding: '8px 10px 4px',
      'border-top': 'var(--bw) solid var(--line)',
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '10.5px',
    });
  });

  // CH-8.1.3: пустая выдача с пояснением — заголовок 13/500 --ink, зазор 2.
  it('sets the empty state with a description', () => {
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.statusRich}`)).toMatchObject({
      display: 'flex',
      'flex-direction': 'column',
      gap: '2px',
    });
    expect(scssDeclarations(rules, `.${mentionSuggestClassNames.statusTitle}`)).toMatchObject({
      color: 'var(--ink)',
      'font-size': '13px',
      'font-weight': '500',
    });
  });

  // AMBT-537: лист упоминаний на 375 лежит над текстом правки — подложка непрозрачная, как у меню «/».
  it('paints the docked sheet with the opaque sheet token, not the translucent overlay one', () => {
    expect(scssDeclarations(rules, '.ambt-mention--docked').background).toBe('var(--sheet)');
  });
});
