import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { wikiPageChipClassNames } from '../classNames';

const rules = readScssRules('src/core/WikiPageChip/styles.scss');

/** Чип страницы вики (K-38, PageChip). jsdom стилей не применяет. */
describe('WikiPageChip styles', () => {
  it('ставит чип в строку текста по кадру: поля 3/8/3/6, рамка --line, подложка --s2', () => {
    expect(scssDeclarations(rules, `.${wikiPageChipClassNames.root}`)).toMatchObject({
      display: 'inline-flex',
      gap: '6px',
      padding: '3px 8px 3px 6px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rb)',
      background: 'var(--s2)',
      'font-size': '13px',
      'vertical-align': '-5px',
    });
  });

  it('обводит ссылку --ink при наведении и пунктирует недоступные', () => {
    expect(
      scssDeclarations(
        rules,
        `a.${wikiPageChipClassNames.root}:not(.${wikiPageChipClassNames.off}):hover`,
      ),
    ).toStrictEqual({ 'border-color': 'var(--ink)' });
    expect(scssDeclarations(rules, `.${wikiPageChipClassNames.off}`)).toStrictEqual({
      'border-style': 'dashed',
      background: 'transparent',
    });
  });

  it('набирает иконку 13 --sub и режет название на 220 (375 — 120)', () => {
    expect(scssDeclarations(rules, `.${wikiPageChipClassNames.icon}`)).toMatchObject({
      width: '13px',
      height: '13px',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${wikiPageChipClassNames.title}`)).toMatchObject({
      'max-width': '220px',
    });
    expect(
      scssDeclarations(rules, `@media (max-width: 767px) .${wikiPageChipClassNames.title}`),
    ).toStrictEqual({ 'max-width': '120px' });
    expect(scssDeclarations(rules, `.${wikiPageChipClassNames.note}`)).toMatchObject({
      color: 'var(--sub)',
      'font-size': '12px',
    });
  });
});
