import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { fieldButtonClassNames } from '../classNames';

type Part = keyof typeof fieldButtonClassNames;

const rules = readScssRules('src/core/FieldButton/styles.scss');

const own = (part: Part) => scssDeclarations(rules, `.${fieldButtonClassNames[part]}`);
const inside = (modifier: Part, part: Part) =>
  scssDeclarations(rules, `.${fieldButtonClassNames[modifier]} .${fieldButtonClassNames[part]}`);
const selectorsWith = (className: string) =>
  rules.filter((rule) => rule.selector.includes(className)).map((rule) => rule.selector);

const hoverRules = rules.filter((rule) => rule.selector.includes(':hover'));

/**
 * Плашка по прототипу: корень :1109, подпись :1110, строка значения :1111,
 * метка :1123, рамка открытого поповера :2671, тоны :2686–2688. jsdom стилей
 * не применяет, поэтому охраняем литералы исходника: откат числа иначе оставил
 * бы CI зелёным.
 */
describe('FieldButton styles', () => {
  it('кладёт плашку на --s2 с рамкой --line, радиусом --ri и полями 10px 12px (прототип :1109)', () => {
    expect(own('root')).toMatchObject({
      padding: '10px 12px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--ri)',
      background: 'var(--s2)',
    });
  });

  // Наведение меняет только рамку — ни фон, ни толщину (прототип :1109 style-hover).
  it('красит при наведении только рамку в --accT (прототип :1109)', () => {
    expect(hoverRules.map((rule) => rule.declarations)).toStrictEqual([
      { 'border-color': 'var(--accT)' },
    ]);
  });

  // Выключенная и статичная плашки — не органы управления: наведение их не красит.
  it('не красит наведением выключенную и статичную плашку', () => {
    expect(hoverRules.map((rule) => rule.selector)).toStrictEqual([
      `.${fieldButtonClassNames.root}:hover:not(:disabled):not(.${fieldButtonClassNames.readOnly})`,
    ]);
  });

  it('обводит открытую плашку рамкой --accT (прототип :2671)', () => {
    expect(own('expanded')).toStrictEqual({ 'border-color': 'var(--accT)' });
  });

  it('набирает подпись 10px .1em капсом цветом --sub с отступом 5 (прототип :1110)', () => {
    expect(own('label')).toMatchObject({
      display: 'block',
      'margin-bottom': '5px',
      color: 'var(--sub)',
      'font-family': 'var(--fl)',
      'font-size': '10px',
      'font-weight': 'var(--flw)',
      'letter-spacing': '0.1em',
      'text-transform': 'uppercase',
    });
  });

  it('ставит значение и каретку в строку 13/500 высотой 18 с зазором 6 (прототип :1111)', () => {
    expect(own('row')).toMatchObject({
      display: 'flex',
      'align-items': 'center',
      gap: '6px',
      color: 'var(--ink)',
      'font-size': '13px',
      'font-weight': '500',
      'line-height': '18px',
    });
  });

  it('обрезает значение многоточием в одну строку (прототип :1111)', () => {
    expect(own('value')).toStrictEqual({
      flex: '1',
      'min-width': '0',
      overflow: 'hidden',
      'text-overflow': 'ellipsis',
      'white-space': 'nowrap',
    });
  });

  it('рисует каретку 9px цветом --sub (прототип :1111)', () => {
    expect(own('caret')).toStrictEqual({ flex: 'none', color: 'var(--sub)', 'font-size': '9px' });
  });

  // Тон красит строку значения, каретка остаётся --sub при любом тоне
  // (прототип :1123: цвет тона на строке, у каретки свой --sub).
  it('не перекрашивает каретку тоном', () => {
    expect(selectorsWith(fieldButtonClassNames.caret)).toStrictEqual([
      `.${fieldButtonClassNames.caret}`,
    ]);
  });

  it.each<[Part, string]>([
    ['muted', 'var(--sub)'],
    ['danger', 'var(--err)'],
    ['warning', 'var(--warn)'],
  ])('красит строку значения тоном %s в %s (прототип :2081, :2686–2688)', (tone, color) => {
    expect(inside(tone, 'row')).toStrictEqual({ color });
  });

  it('набирает метку моноширинным 12px (прототип :1123)', () => {
    expect(inside('mono', 'value')).toStrictEqual({
      'font-family': 'var(--fm)',
      'font-size': '12px',
    });
  });

  it('снимает со строки метки вес 500 (прототип :1123)', () => {
    expect(inside('mono', 'row')).toStrictEqual({ 'font-weight': '400' });
  });
});
