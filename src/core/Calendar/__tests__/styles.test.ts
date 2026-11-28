import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { calendarClassNames as c } from '../classNames';

const rules = readScssRules('src/core/Calendar/styles.scss');
const rule = (selector: string) => scssDeclarations(rules, selector);

/**
 * Литералы календаря — по прототипу (:1160–1179, состояния дня :2663–2664).
 * jsdom стилей не применяет, поэтому охраняем исходник: откат числа иначе
 * оставил бы CI зелёным (ADR-032).
 */
describe('Calendar styles', () => {
  it('раскладывает ряд быстрых кнопок (прототип :1161)', () => {
    expect(rule(`.${c.shortcuts}`)).toMatchObject({
      display: 'flex',
      'flex-wrap': 'wrap',
      gap: '6px',
      'margin-bottom': '10px',
      padding: '2px 2px 10px',
      'border-bottom': '1px solid var(--line)',
    });
  });

  it('набирает быструю кнопку моно-капсом 10.5 (прототип :1163, :2668)', () => {
    expect(rule(`.${c.shortcut}`)).toMatchObject({
      padding: '5px 8px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rb)',
      background: 'transparent',
      color: 'var(--ink)',
      'font-family': 'var(--fm)',
      'font-size': '10.5px',
      'letter-spacing': '0.05em',
      'text-transform': 'uppercase',
    });
    expect(rule(`.${c.shortcut}:hover`)).toEqual({ 'border-color': 'var(--accT)' });
    expect(rule(`.${c.shortcutDanger}`)).toEqual({ color: 'var(--err)' });
  });

  it('ставит шапку месяца и стрелки 26×26 (прототип :1166–1169)', () => {
    expect(rule(`.${c.header}`)).toMatchObject({
      'justify-content': 'space-between',
      'margin-bottom': '6px',
      padding: '0 2px',
    });
    expect(rule(`.${c.nav}`)).toMatchObject({
      width: '26px',
      height: '26px',
      padding: '0 0 2px',
      border: 'none',
      'border-radius': 'var(--ri)',
      color: 'var(--sub)',
      'font-size': '17px',
      'line-height': '1',
    });
    expect(rule(`.${c.nav}:hover`)).toEqual({ background: 'var(--s2)', color: 'var(--ink)' });
    expect(rule(`.${c.title}`)).toEqual({ 'font-size': '13px', 'font-weight': '600' });
  });

  it('держит сетку 7 колонок с зазором 2 (прототип :1171)', () => {
    expect(rule(`.${c.grid}`)).toEqual({
      display: 'grid',
      'grid-template-columns': 'repeat(7, 1fr)',
      gap: '2px',
    });
    // Строки role="row" в раскладке не участвуют — сетка остаётся плоской.
    expect(rule(`.${c.row}`)).toEqual({ display: 'contents' });
  });

  it('набирает дни недели моно 10 (прототип :1173)', () => {
    expect(rule(`.${c.weekday}`)).toMatchObject({
      padding: '4px 0 6px',
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '10px',
      'letter-spacing': '0.06em',
      'text-align': 'center',
      'text-transform': 'uppercase',
    });
  });

  it('рисует день кнопкой h32 моно 12 (прототип :1176, :2664)', () => {
    expect(rule(`.${c.day}`)).toMatchObject({
      height: '32px',
      padding: '0',
      border: 'var(--bw) solid transparent',
      'border-radius': 'var(--ri)',
      background: 'transparent',
      color: 'var(--ink)',
      'font-family': 'var(--fm)',
      'font-size': '12px',
      'font-weight': '400',
      cursor: 'pointer',
    });
    expect(rule(`.${c.day}:hover`)).toEqual({ 'border-color': 'var(--accT)' });
  });

  it('красит состояния дня (прототип :2663–2664)', () => {
    expect(rule(`.${c.daySelected}`)).toEqual({
      background: 'var(--accent)',
      color: 'var(--accInk)',
      'font-weight': '600',
    });
    expect(rule(`.${c.dayToday}`)).toEqual({
      'border-color': 'var(--accT)',
      'font-weight': '600',
    });
    expect(rule(`.${c.dayPast}`)).toEqual({ color: 'var(--sub)' });
  });

  // Период (TW-21.47, PopoverPanel `st=range`): дни между границами — --s2,
  // «Сбросить» — --sub, нажатая граница — рамка --accT.
  it('красит период и кнопки его границ (TW-21.47)', () => {
    expect(rule(`.${c.dayInRange}`)).toEqual({ background: 'var(--s2)' });
    expect(rule(`.${c.shortcutMuted}`)).toEqual({ color: 'var(--sub)' });
    expect(rule(`.${c.shortcutActive}`)).toEqual({ 'border-color': 'var(--accT)' });
    // Граница периода закрашена как выбранный день: его правило идёт после подложки.
    const selectors = rules.map((entry) => entry.selector);
    expect(selectors.indexOf(`.${c.daySelected}`)).toBeGreaterThan(
      selectors.indexOf(`.${c.dayInRange}`),
    );
  });

  // Прошедший день выбирается (`off: false`): ни одно правило не гасит ему
  // указатель и не выключает его.
  it('не выключает прошедший день', () => {
    expect(rule(`.${c.dayPast}`)['pointer-events']).toBeUndefined();
    expect(rule(`.${c.dayPast}`).cursor).toBeUndefined();
  });

  // Кольцо — решение кита (ADR-032, решение 3): 2px и отступ 2 — как на :1621
  // прототипа и у Button/Tabs/Drawer, цвет китовый --accent.
  it('рисует кольцо фокуса у дня, стрелок и быстрых кнопок', () => {
    const ring = { outline: '2px solid var(--accent)', 'outline-offset': '2px' };

    expect(rule(`.${c.day}:focus-visible`)).toEqual(ring);
    expect(rule(`.${c.nav}:focus-visible`)).toEqual(ring);
    expect(rule(`.${c.shortcut}:focus-visible`)).toEqual(ring);
  });

  // CSS-класс — публичная поверхность (ADR-032, решение 4): пустой класс без
  // правила пришлось бы потом снимать мажорным бампом.
  it('держит правило на каждый класс календаря', () => {
    const selectors = rules.map((entry) => entry.selector);

    for (const className of Object.values(c)) {
      expect(selectors, className).toContain(`.${className}`);
    }
  });
});
