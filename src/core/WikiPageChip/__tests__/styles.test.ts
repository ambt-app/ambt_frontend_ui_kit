import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { wikiPageChipClassNames } from '../classNames';

const rules = readScssRules('src/core/WikiPageChip/styles.scss');

/** Чип страницы вики — геометрия чипа задачи K-25. jsdom стилей не применяет. */
describe('WikiPageChip styles', () => {
  it('ставит чип 24 в строку текста: --s2, рамка --line, радиус --rb', () => {
    expect(scssDeclarations(rules, `.${wikiPageChipClassNames.root}`)).toMatchObject({
      display: 'inline-flex',
      height: '24px',
      padding: '0 7px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rb)',
      background: 'var(--s2)',
      'vertical-align': '-3px',
    });
  });

  it('рисует удалённую страницу пунктиром без подложки', () => {
    expect(scssDeclarations(rules, `.${wikiPageChipClassNames.deleted}`)).toStrictEqual({
      'border-style': 'dashed',
      background: 'transparent',
    });
  });

  it('режет название на 220 и пространство на 140 (375 — 120 и 80)', () => {
    expect(scssDeclarations(rules, `.${wikiPageChipClassNames.title}`)).toMatchObject({
      'max-width': '220px',
      'text-overflow': 'ellipsis',
    });
    expect(scssDeclarations(rules, `.${wikiPageChipClassNames.space}`)).toMatchObject({
      'max-width': '140px',
      color: 'var(--sub)',
    });
    expect(
      scssDeclarations(rules, `@media (max-width: 767px) .${wikiPageChipClassNames.title}`),
    ).toStrictEqual({ 'max-width': '120px' });
    expect(
      scssDeclarations(rules, `@media (max-width: 767px) .${wikiPageChipClassNames.space}`),
    ).toStrictEqual({ 'max-width': '80px' });
  });
});
