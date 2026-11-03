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

  // K-41: упоминание-ссылка в покое без подчёркивания — правило сильнее
  // `.ambt-rich-text__content a`; подчёркивание — только при наведении.
  it('держит упоминание-ссылку без подчёркивания в покое и подчёркивает при наведении', () => {
    expect(
      scssDeclarations(rules, '.ambt-rich-text__mention.ambt-rich-text__mention--link'),
    ).toMatchObject({ 'text-decoration': 'none' });
    expect(
      scssDeclarations(rules, '.ambt-rich-text__mention.ambt-rich-text__mention--link:hover'),
    ).toStrictEqual({
      'text-decoration': 'underline',
      'text-decoration-thickness': '1px',
      'text-underline-offset': '3px',
    });
    expect(scssDeclarations(rules, 'button.ambt-rich-text__mention--link')).toStrictEqual({
      'line-height': 'normal',
    });
  });
});
