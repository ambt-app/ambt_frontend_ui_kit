import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { buttonClassNames } from '../../Button/classNames';
import { chipClassNames } from '../classNames';

const chipRules = readScssRules('src/core/Chip/styles.scss');
const buttonRules = readScssRules('src/core/Button/styles.scss');

/**
 * Кольцо фокуса — один орган на весь кит (прототип :1621). jsdom стилей не
 * применяет, поэтому охраняем литералы исходника: откат отступа на 1px иначе
 * оставил бы CI зелёным (ADR-032, решение 1).
 */
describe('Chip focus ring', () => {
  it('даёт крестику то же кольцо, что базовой кнопке (прототип :1621)', () => {
    expect(scssDeclarations(chipRules, `.${chipClassNames.dismiss}:focus-visible`)).toStrictEqual(
      scssDeclarations(buttonRules, `.${buttonClassNames.root}:focus-visible`),
    );
  });

  it('держит кольцо 2px с отступом 2px (прототип :1621)', () => {
    expect(scssDeclarations(chipRules, `.${chipClassNames.dismiss}:focus-visible`)).toStrictEqual({
      outline: '2px solid var(--accent)',
      'outline-offset': '2px',
    });
  });
});
