import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { entityDrawerStateClassNames } from '../classNames';

const rules = readScssRules('src/core/EntityDrawerState/styles.scss');

/** Состояние в панели flush (ADR-074). jsdom стилей не применяет. */
describe('EntityDrawerState styles', () => {
  // Ревью #123: длинное пояснение не уносит «Повторить» за край.
  it('прокручивает тело под «Закрыть» в высоту панели', () => {
    expect(scssDeclarations(rules, `.${entityDrawerStateClassNames.root}`)).toMatchObject({
      height: '100%',
      'min-height': '0',
      padding: '26px 30px 0',
    });
    expect(scssDeclarations(rules, `.${entityDrawerStateClassNames.body}`)).toMatchObject({
      flex: '1 1 auto',
      'min-height': '0',
      'overflow-y': 'auto',
      'overscroll-behavior': 'contain',
    });
    expect(scssDeclarations(rules, `.${entityDrawerStateClassNames.top}`)).toMatchObject({
      flex: 'none',
    });
  });
});
