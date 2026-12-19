import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { commentReactionsClassNames } from '../classNames';
import { COMMENT_REACTION_CODES, COMMENT_REACTION_EMOJI } from '../consts';
import {
  hasCommentReactionChips,
  isCommentReactionCode,
  needsCommentReactionPeople,
  resolveCommentReactionChips,
  resolveCommentReactionsLabels,
  resolveReactionGridTarget,
} from '../logic';

describe('набор реакций (ADR-083, решение 1)', () => {
  // Три смысловых ряда по шесть, пары рядом: 👍 👎, ✅ ❌, 👀 ⏳.
  it('keeps eighteen codes in the order of the frame', () => {
    expect(COMMENT_REACTION_CODES).toEqual([
      'thumbs_up',
      'thumbs_down',
      'ok_hand',
      'hundred',
      'check',
      'x',
      'heart',
      'pray',
      'clap',
      'tada',
      'fire',
      'rocket',
      'smile',
      'open_mouth',
      'cry',
      'thinking',
      'eyes',
      'hourglass',
    ]);
    expect(COMMENT_REACTION_CODES.map((code) => COMMENT_REACTION_EMOJI[code]).join('')).toBe(
      '👍👎👌💯✅❌❤️🙏👏🎉🔥🚀😄😮😢🤔👀⏳',
    );
    // Код — форма столбца сервера `^[a-z_]{1,32}$`.
    for (const code of COMMENT_REACTION_CODES) {
      expect(code).toMatch(/^[a-z_]{1,32}$/);
    }
  });

  it('knows only the codes of the set', () => {
    expect(isCommentReactionCode('hourglass')).toBe(true);
    expect(isCommentReactionCode('smiley')).toBe(false);
  });
});

describe('resolveCommentReactionChips', () => {
  it('keeps the server order and drops unknown codes and zero counts', () => {
    const chips = resolveCommentReactionChips([
      { code: 'tada', count: 2, reactedByMe: false },
      { code: 'smiley', count: 1, reactedByMe: true },
      { code: 'thumbs_up', count: 0, reactedByMe: false },
      { code: 'eyes', count: 1, reactedByMe: true },
    ]);

    expect(chips.map((chip) => [chip.code, chip.emoji])).toEqual([
      ['tada', '🎉'],
      ['eyes', '👀'],
    ]);
    expect(hasCommentReactionChips([{ code: 'smiley', count: 1, reactedByMe: false }])).toBe(false);
  });
});

describe('resolveCommentReactionsLabels', () => {
  it('formats who reacted: two names and the rest by count', () => {
    const labels = resolveCommentReactionsLabels();

    expect(labels.who(['A', 'B', 'C'], 5)).toBe('A, B and 3 more');
    expect(labels.who(['A', 'B'], 2)).toBe('A, B');
    expect(labels.who(['A'], 1)).toBe('A');
    // Сервер отдаёт до 20 идентификаторов, остальные — числом.
    expect(labels.whoAll(['A', 'B'], 22)).toBe('A, B and 20 more');
    expect(labels.chip('Like', 3, true)).toBe('Like: 3, including you');
    expect(labels.more(12)).toBe('Show 12 more reactions');
  });

  it('merges the consumer labels of the codes one by one', () => {
    const labels = resolveCommentReactionsLabels({ reactions: { thumbs_up: 'Нравится' } });

    expect(labels.reactions.thumbs_up).toBe('Нравится');
    expect(labels.reactions.hourglass).toBe('Waiting');
  });
});

describe('resolveReactionGridTarget', () => {
  it('walks the 6×3 grid', () => {
    expect(resolveReactionGridTarget(0, 'ArrowRight', 18, 6)).toBe(1);
    expect(resolveReactionGridTarget(5, 'ArrowRight', 18, 6)).toBe(6);
    expect(resolveReactionGridTarget(17, 'ArrowRight', 18, 6)).toBe(0);
    expect(resolveReactionGridTarget(0, 'ArrowLeft', 18, 6)).toBe(17);
    expect(resolveReactionGridTarget(2, 'ArrowDown', 18, 6)).toBe(8);
    expect(resolveReactionGridTarget(14, 'ArrowDown', 18, 6)).toBe(14);
    expect(resolveReactionGridTarget(8, 'ArrowUp', 18, 6)).toBe(2);
    expect(resolveReactionGridTarget(2, 'ArrowUp', 18, 6)).toBe(2);
    expect(resolveReactionGridTarget(9, 'Home', 18, 6)).toBe(0);
    expect(resolveReactionGridTarget(9, 'End', 18, 6)).toBe(17);
    expect(resolveReactionGridTarget(9, 'Enter', 18, 6)).toBeNull();
  });
});

/** Числа кадров NF-22: jsdom стилей не применяет, откат литерала ловят эти проверки. */
describe('CommentReactions styles', () => {
  const rules = readScssRules('src/core/CommentReactions/styles.scss');

  it('draws the chip and the pressed chip of the frame', () => {
    expect(scssDeclarations(rules, `.${commentReactionsClassNames.chip}`)).toMatchObject({
      height: '28px',
      padding: '0 10px 0 8px',
      'border-radius': 'var(--rp)',
    });
    expect(scssDeclarations(rules, `.${commentReactionsClassNames.chipPressed}`)).toMatchObject({
      'border-color': 'var(--accT)',
      background: 'color-mix(in srgb, var(--accent) 14%, transparent)',
      color: 'var(--accT)',
    });
  });

  it('lays out the menu 6×3 of 30 px cells', () => {
    expect(scssDeclarations(rules, `.${commentReactionsClassNames.grid}`)).toStrictEqual({
      display: 'grid',
      'grid-template-columns': 'repeat(6, 30px)',
      gap: '2px',
    });
    expect(scssDeclarations(rules, `.${commentReactionsClassNames.cell}`)).toMatchObject({
      width: '30px',
      height: '30px',
      'font-size': '17px',
    });
  });
});

// AMBT-497 (ADR-101, решение 6): «кто» по требованию.
describe('needsCommentReactionPeople', () => {
  it('asks for the names while fewer than all of them are known', () => {
    // Чат отдаёт в выдаче три идентификатора из семи.
    expect(needsCommentReactionPeople({ count: 7, people: ['A', 'B', 'C'] })).toBe(true);
    expect(needsCommentReactionPeople({ count: 2 })).toBe(true);
    expect(needsCommentReactionPeople({ count: 2, people: ['A', 'B'] })).toBe(false);
  });

  it('stops at the twenty names a chip keeps', () => {
    const twenty = Array.from({ length: 20 }, (_, index) => `P${index}`);
    expect(needsCommentReactionPeople({ count: 35, people: twenty.slice(0, 19) })).toBe(true);
    expect(needsCommentReactionPeople({ count: 35, people: twenty })).toBe(false);
  });

  it('does not ask again while a request is under way', () => {
    expect(needsCommentReactionPeople({ count: 7, people: ['A'], peopleLoading: true })).toBe(
      false,
    );
  });

  it('keeps the loading text in the default labels', () => {
    expect(resolveCommentReactionsLabels().loading).toBe('Loading…');
    expect(resolveCommentReactionsLabels({ loading: 'Загрузка…' }).loading).toBe('Загрузка…');
  });
});
