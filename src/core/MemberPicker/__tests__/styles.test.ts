import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { avatarClassNames } from '../../Avatar/classNames';
import { memberPickerClassNames as cls } from '../classNames';

const rules = readScssRules('src/core/MemberPicker/styles.scss');

/**
 * Плашка человека — кит-Avatar с классом `.ambt-member-badge` (AMBT-481). jsdom
 * раскладку не считает, поэтому охраняем литерал исходника: без него grid плашки
 * перебивает inline-flex Avatar, и портретное фото вылезает вниз — в плашке
 * макушка вместо центра (замечание Cursor на kit#155).
 */
describe('MemberBadge styles', () => {
  it('возвращает плашке человека раскладку Avatar', () => {
    expect(scssDeclarations(rules, `.${avatarClassNames.root}.${cls.badge}`).display).toBe(
      'inline-flex',
    );
  });

  it('оставляет плашке отдела grid', () => {
    expect(scssDeclarations(rules, `.${cls.badge}`).display).toBe('grid');
  });
});
