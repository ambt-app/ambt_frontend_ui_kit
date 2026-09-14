import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { actionSheetClassNames } from '../classNames';

const rules = readScssRules('src/core/ActionSheet/styles.scss');

/**
 * Состояния пункта листа: jsdom стилей не применяет, и без этих проверок откат
 * правила в `styles.scss` оставлял бы CI зелёным.
 */
describe('ActionSheetItem styles', () => {
  // Пункт, выключенный без потери фокуса (`aria-disabled`, лист меню с
  // клавиатурой): курсор тот же, что у `disabled`, а фокус виден по фону.
  it('treats aria-disabled like disabled and still shows the keyboard focus', () => {
    expect(
      scssDeclarations(rules, `.${actionSheetClassNames.item}[aria-disabled='true']`),
    ).toStrictEqual({ cursor: 'default' });
    expect(
      scssDeclarations(rules, `.${actionSheetClassNames.item}:focus-visible:not(:disabled)`),
    ).toStrictEqual({ background: 'var(--s2)' });
  });
});
