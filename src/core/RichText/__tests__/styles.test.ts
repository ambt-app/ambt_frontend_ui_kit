import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';

const rules = readScssRules('src/core/RichText/styles.scss');

/**
 * jsdom стилей не применяет и CSS TipTap в документ не дописывает, поэтому
 * охраняем исходник: откат правила оставлял бы CI зелёным.
 */
describe('RichText styles', () => {
  // TipTap дописывает `.ProseMirror pre { white-space: pre-wrap }` (0,1,1) в конец
  // head. Правило кита обязано быть специфичнее, иначе код переносится (AMBT-108).
  it('keeps code blocks unwrapped over the CSS of TipTap', () => {
    expect(scssDeclarations(rules, '.ambt-rich-text .ambt-rich-text__content pre')).toStrictEqual({
      'white-space': 'pre',
    });
  });
});
