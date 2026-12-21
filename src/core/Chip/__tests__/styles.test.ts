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

/** Кадр CH-3.8.3: ушедший — пунктир тем же --line, без заливки, --sub; не погашенный чип. */
describe('Chip gone', () => {
  it('рисует рамку пунктиром, без заливки, цветом --sub (CH-3.8.3)', () => {
    expect(scssDeclarations(chipRules, `.${chipClassNames.gone}`)).toStrictEqual({
      'border-style': 'dashed',
      background: 'transparent',
      color: 'var(--sub)',
    });
  });

  it('не гасит чип: ни прозрачности, ни pointer-events', () => {
    const gone = scssDeclarations(chipRules, `.${chipClassNames.gone}`);

    expect(gone).not.toHaveProperty('opacity');
    expect(gone).not.toHaveProperty('pointer-events');
  });
});

describe('Chip dismissDisabled', () => {
  const selector = `.${chipClassNames.root}:not(.${chipClassNames.disabled}) .${chipClassNames.dismiss}:disabled`;

  it('гасит только крестик чипа, который сам не погашен', () => {
    expect(scssDeclarations(chipRules, selector)).toStrictEqual({
      opacity: '0.55',
      cursor: 'default',
      'pointer-events': 'none',
    });
  });

  it('прозрачность крестика совпадает с погашенным чипом', () => {
    expect(scssDeclarations(chipRules, selector).opacity).toBe(
      scssDeclarations(chipRules, `.${chipClassNames.disabled}`).opacity,
    );
  });
});
