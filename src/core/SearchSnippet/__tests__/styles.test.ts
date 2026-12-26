import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { searchSnippetClassNames as c } from '../classNames';

const rules = readScssRules('src/core/SearchSnippet/styles.scss');

/** Литералы — `ChatSearch.dc.html`, строка выдачи (CH-12.2). jsdom стилей не применяет. */
describe('SearchSnippet styles', () => {
  it('фрагмент 13.5, строка 1.5, перенос где угодно', () => {
    expect(scssDeclarations(rules, `.${c.root}`)).toMatchObject({
      'font-size': '13.5px',
      'line-height': '1.5',
      'overflow-wrap': 'anywhere',
    });
  });

  it('совпадение — 12% --accent, вес 600, радиус --rb', () => {
    expect(scssDeclarations(rules, `.${c.hit}`)).toStrictEqual({
      'border-radius': 'var(--rb)',
      background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
      color: 'inherit',
      'font-weight': '600',
    });
  });

  it('sm — 12.5', () => {
    expect(scssDeclarations(rules, `.${c.sm}`)).toStrictEqual({
      'font-size': '12.5px',
      'line-height': '1.4',
    });
  });
});
