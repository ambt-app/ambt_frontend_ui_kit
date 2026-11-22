import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { avatarStackClassNames as c } from '../classNames';

const rules = readScssRules('src/core/AvatarStack/styles.scss');

/**
 * Литералы K-13 из кадров NF-08 (`TaskDrawer`, шапка): jsdom стилей не
 * применяет, поэтому охраняем исходник.
 */
describe('AvatarStack styles', () => {
  it('заводит каждую следующую плашку на 6 поверх предыдущей', () => {
    expect(scssDeclarations(rules, `.${c.item} + .${c.item}`)).toStrictEqual({
      'margin-left': '-6px',
    });
    expect(scssDeclarations(rules, `.${c.item}`)).toStrictEqual({ position: 'relative' });
  });

  it.each<[string, string]>([
    [c.ringPanel, 'var(--sfM)'],
    [c.ringPage, 'var(--bgS)'],
    [c.ringSurface, 'var(--surface)'],
  ])('%s — кольцо 2px %s', (ring, color) => {
    expect(scssDeclarations(rules, `.${ring} .${c.item}`)).toStrictEqual({
      'box-shadow': `0 0 0 2px ${color}`,
    });
  });

  it('кладёт «+N» на непрозрачную подложку моно --ink', () => {
    expect(scssDeclarations(rules, `.${c.more}`)).toStrictEqual({
      background: 'linear-gradient(var(--s2), var(--s2)), var(--bgS)',
      color: 'var(--ink)',
      'font-family': 'var(--fm)',
    });
  });

  it('пишет «Никто не следит» 12.5 --sub', () => {
    expect(scssDeclarations(rules, `.${c.empty}`)).toMatchObject({
      color: 'var(--sub)',
      'font-size': '12.5px',
    });
  });

  it('даёт стопке-кнопке высоту 30, кольцо фокуса и цель 44 на узком', () => {
    expect(scssDeclarations(rules, `.${c.interactive}`)).toMatchObject({
      'min-height': '30px',
      padding: '0 2px',
      'border-radius': 'var(--rb)',
    });
    expect(scssDeclarations(rules, `.${c.interactive}:focus-visible`)).toStrictEqual({
      outline: '2px solid var(--accent)',
      'outline-offset': '2px',
    });
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${c.interactive}`)).toStrictEqual({
      'min-height': '44px',
    });
  });
});
