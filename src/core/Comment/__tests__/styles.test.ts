import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { commentClassNames } from '../classNames';

const rules = readScssRules('src/core/Comment/styles.scss');

/**
 * Числа K-16 из проекта Claude Design (кадры NF-07, TaskDrawer): jsdom стилей
 * не применяет, и без этих проверок откат литерала оставлял бы CI зелёным.
 */
describe('CommentMention tint (ревью #126)', () => {
  it('держит тон 12 % и поля у упоминания-ссылки сильнее сброса ссылки', () => {
    const tintRules = readScssRules('src/core/Comment/styles.scss');
    expect(
      scssDeclarations(tintRules, '.ambt-comment__mention--link.ambt-comment__mention--tint'),
    ).toStrictEqual({
      padding: '0 3px',
      'border-radius': 'var(--rb)',
      background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
    });
  });
});

describe('Comment styles', () => {
  it('lays out the row of the frame', () => {
    expect(scssDeclarations(rules, `.${commentClassNames.root}`)).toStrictEqual({
      display: 'flex',
      gap: '10px',
      margin: '0 -10px',
      padding: '10px',
      'border-radius': 'var(--ri)',
    });
  });

  // Живой чужой комментарий: 12% --accent и рамка --accT внутрь.
  it('highlights a live comment', () => {
    expect(scssDeclarations(rules, `.${commentClassNames.highlighted}`)).toStrictEqual({
      background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
      'box-shadow': 'inset 0 0 0 var(--bw) var(--accT)',
    });
  });

  it('sets the author, the time and the edit mark of the frame', () => {
    expect(scssDeclarations(rules, `.${commentClassNames.author}`)).toStrictEqual({
      'font-size': '13px',
      'font-weight': '600',
    });
    for (const className of [commentClassNames.time, commentClassNames.edited]) {
      expect(scssDeclarations(rules, `.${className}`)).toStrictEqual({
        color: 'var(--sub)',
        'font-family': 'var(--fm)',
        'font-size': '11px',
      });
    }
  });

  // Действия — ссылки кита с полями кадра: 2 и 4, на 375 — 12 и 4.
  it('pads the text actions for the pointer and for the finger', () => {
    const actionRules = rules.filter((rule) =>
      rule.selector.endsWith(`.${commentClassNames.actions} .ambt-button`),
    );
    expect(actionRules.map((rule) => [rule.selector, rule.declarations.padding])).toEqual([
      [`.${commentClassNames.actions} .ambt-button`, '2px 4px'],
      [`@media (max-width: 767px) .${commentClassNames.actions} .ambt-button`, '12px 4px'],
    ]);
  });

  it('sets the text, the mention and the link of the frame', () => {
    expect(scssDeclarations(rules, `.${commentClassNames.body}`)).toMatchObject({
      'font-size': '13.5px',
      'line-height': '1.55',
      'overflow-wrap': 'anywhere',
      'white-space': 'pre-wrap',
    });
    expect(scssDeclarations(rules, `.${commentClassNames.mention}`)).toStrictEqual({
      color: 'var(--accT)',
      'font-weight': '500',
    });
    expect(scssDeclarations(rules, `.${commentClassNames.link}`)).toStrictEqual({
      color: 'var(--accT)',
      'text-decoration': 'underline',
      'text-underline-offset': '2px',
    });
  });

  // «Бывший участник»: имя и плашка --sub.
  it('greys out a former member', () => {
    expect(
      scssDeclarations(rules, `.${commentClassNames.former} .${commentClassNames.author}`),
    ).toStrictEqual({ color: 'var(--sub)' });
    expect(
      scssDeclarations(rules, `.${commentClassNames.former} .${commentClassNames.avatar}`),
    ).toStrictEqual({ background: 'var(--sub)' });
  });

  it('sets the hint under the editor', () => {
    expect(scssDeclarations(rules, `.${commentClassNames.editHint}`)).toStrictEqual({
      flex: '1',
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '10.5px',
    });
  });
});

/** Числа кадров NF-21 (ответы): сдвиг ветки и поля ответа. */
describe('Comment thread styles (NF-21)', () => {
  it('draws the thread line from the middle of the root plate', () => {
    expect(scssDeclarations(rules, `.${commentClassNames.replies}`)).toStrictEqual({
      display: 'flex',
      'flex-direction': 'column',
      margin: '0 -10px 0 13px',
      'border-left': 'var(--mw) solid var(--line)',
    });
    expect(
      scssDeclarations(rules, `.${commentClassNames.root}.${commentClassNames.reply}`),
    ).toStrictEqual({
      margin: '0',
      padding: '10px 10px 10px 24px',
      'border-radius': '0 var(--ri) var(--ri) 0',
    });
  });

  it('draws the stub plate dashed', () => {
    expect(scssDeclarations(rules, `.${commentClassNames.ghost}`)).toMatchObject({
      width: '28px',
      height: '28px',
      border: 'var(--bw) dashed var(--line)',
    });
  });
});
