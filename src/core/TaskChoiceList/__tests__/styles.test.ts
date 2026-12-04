import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { taskChoiceListClassNames as c } from '../classNames';

const rules = readScssRules('src/core/TaskChoiceList/styles.scss');

/** Литералы NF-20 из `NewTaskModal`: jsdom стилей не применяет. */
describe('TaskChoiceList styles', () => {
  it('область под заголовком держит 5 строк по 34 (на листе — 3 по 44), блок высоты не задаёт', () => {
    expect(scssDeclarations(rules, `.${c.root}`)).toMatchObject({ gap: '6px' });
    expect(scssDeclarations(rules, `.${c.root}`)).not.toHaveProperty('min-height');
    expect(scssDeclarations(rules, `.${c.body}`)).toStrictEqual({ 'min-height': '178px' });
    expect(scssDeclarations(rules, `.${c.sheet} .${c.body}`)).toStrictEqual({
      'min-height': '136px',
    });
    expect(scssDeclarations(rules, `.${c.hintHidden}`)).toStrictEqual({ visibility: 'hidden' });
  });

  it('у строки своя сетка, как в кадре; на листе колонки задачи нет', () => {
    expect(scssDeclarations(rules, `.${c.list}`)).toMatchObject({ gap: '2px' });
    expect(scssDeclarations(rules, `.${c.row}`)).toMatchObject({
      'grid-template-columns': '16px auto minmax(0, 1fr) auto auto',
      'column-gap': '8px',
      'min-height': '34px',
      margin: '0 -8px',
      padding: '0 8px',
    });
    expect(scssDeclarations(rules, `.${c.sheet} .${c.row}`)).toStrictEqual({
      'grid-template-columns': '20px auto minmax(0, 1fr) auto',
      'min-height': '44px',
    });
    expect(scssDeclarations(rules, `.${c.done}`)).toMatchObject({ 'grid-column': '-2' });
  });

  it('выбранная — подложка --s2, кольцо --accT внутрь, название 500', () => {
    expect(scssDeclarations(rules, `.${c.rowChecked}`)).toStrictEqual({
      background: 'var(--s2)',
      'box-shadow': 'inset 0 0 0 var(--bw) var(--accT)',
    });
    expect(scssDeclarations(rules, `.${c.rowChecked} .${c.title}`)).toStrictEqual({
      'font-weight': '500',
    });
  });

  it('кольцо на листе — 20 с точкой 10', () => {
    expect(scssDeclarations(rules, `.${c.sheet} .${c.radio} .ambt-radio__control`)).toStrictEqual({
      width: '20px',
      height: '20px',
    });
    expect(scssDeclarations(rules, `.${c.sheet} .${c.radio} .ambt-radio__dot`)).toStrictEqual({
      width: '10px',
      height: '10px',
    });
  });

  it('ключ — моно 12 / 500 --accT с подчёркиванием, название — 13 с многоточием', () => {
    expect(scssDeclarations(rules, `.${c.key}`)).toMatchObject({
      color: 'var(--accT)',
      'font-family': 'var(--fm)',
      'font-size': '12px',
      'font-weight': '500',
      'text-decoration': 'underline',
    });
    expect(scssDeclarations(rules, `.${c.title}`)).toMatchObject({
      'font-size': '13px',
      'text-overflow': 'ellipsis',
      'white-space': 'nowrap',
    });
  });

  it('«Готово» — 11 / 500 --ok в рамке --line; «Похожих нет» — 13 --sub с линией сверху', () => {
    expect(scssDeclarations(rules, `.${c.done}`)).toMatchObject({
      padding: '1px 6px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rb)',
      color: 'var(--ok)',
      'font-size': '11px',
      'font-weight': '500',
    });
    expect(scssDeclarations(rules, `.${c.empty}`)).toMatchObject({
      'min-height': '34px',
      'border-top': 'var(--bw) solid var(--line)',
      color: 'var(--sub)',
      'font-size': '13px',
    });
  });
});
