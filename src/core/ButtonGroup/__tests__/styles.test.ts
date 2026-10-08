import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { buttonGroupClassNames } from '../classNames';

const rules = readScssRules('src/core/ButtonGroup/styles.scss');
const rootSelector = `.${buttonGroupClassNames.root}`;

describe('ButtonGroup styles', () => {
  // Рамку, радиус и подложку держит группа, а не кнопки внутри: иначе на стыке
  // вышла бы двойная линия, а подложка красилась бы по частям.
  it('рисует общую рамку и радиус кнопочного семейства', () => {
    expect(scssDeclarations(rules, rootSelector)).toMatchObject({
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rb)',
      display: 'inline-flex',
    });
  });

  // Обрезки у группы быть не должно: кольцо клавиатурного фокуса у кнопок кита
  // лежит за их боксом (`outline` 2px с отступом 2px), полей у группы нет, и
  // `overflow: clip` спрятал бы его целиком — вместе со смыслом компонента.
  it('не обрезает содержимое, чтобы не съесть кольцо фокуса', () => {
    expect(scssDeclarations(rules, rootSelector).overflow).toBeUndefined();
  });

  // Углы подгоняются к плашке вручную: внутренние квадратные, внешние — по
  // радиусу группы. Рамка у кнопок внутри снимается: она есть всегда, пусть и
  // прозрачная, и добавляла плашке две толщины сверх одиночной кнопки рядом.
  it('квадратит внутренние углы кнопок и скругляет внешние', () => {
    expect(scssDeclarations(rules, `${rootSelector} > *`)).toStrictEqual({
      'border-width': '0',
      'border-radius': '0',
    });
    expect(scssDeclarations(rules, `${rootSelector} > *:first-child`)).toStrictEqual({
      'border-top-left-radius': 'var(--rb)',
      'border-bottom-left-radius': 'var(--rb)',
    });
    expect(scssDeclarations(rules, `${rootSelector} > *:last-child`)).toStrictEqual({
      'border-top-right-radius': 'var(--rb)',
      'border-bottom-right-radius': 'var(--rb)',
    });
  });

  // На стыке поля соседей складывались в двойное: у прототипа «✕» стоит в 8 от
  // каретки, а выходило 24. Остаётся одно поле — у правого соседа.
  it('оставляет на стыке одно поле вместо двух', () => {
    expect(scssDeclarations(rules, `${rootSelector} > *:not(:last-child)`)).toStrictEqual({
      'padding-right': '0',
    });
    expect(scssDeclarations(rules, `${rootSelector} > *:not(:first-child)`)).toStrictEqual({
      'padding-left': '8px',
    });
  });

  // Квадрат иконочной кнопки внутри плашки уступает место полям: жёсткая ширина
  // их не слышит.
  it('распускает квадрат иконочной кнопки внутри плашки', () => {
    expect(scssDeclarations(rules, `${rootSelector} > .ambt-button--icon-only`)).toMatchObject({
      width: 'auto',
      'padding-right': '14px',
    });
  });

  // Та же вторая поверхность, что у нажатой одиночной кнопки.
  it('кладёт под применённую плашку вторую поверхность', () => {
    expect(scssDeclarations(rules, `${rootSelector}[data-active="true"]`)).toStrictEqual({
      background: 'var(--s2)',
    });
  });

  // Нажатая кнопка в применённой плашке второй подложки не кладёт: --s2
  // полупрозрачна, и на тёмных стилистиках сегмент выходил бы темнее плашки.
  it('не красит нажатую кнопку поверх применённой плашки', () => {
    for (const variant of ['ambt-button--ghost', 'ambt-button--secondary']) {
      expect(
        scssDeclarations(
          rules,
          `${rootSelector}[data-active="true"] > .${variant}[data-active="true"]`,
        ),
      ).toStrictEqual({ background: 'transparent' });
    }
    // Заливку основной правило не снимает: --s2 у неё нет, своя подложка — акцент.
    expect(
      scssDeclarations(
        rules,
        `${rootSelector}[data-active="true"] > .ambt-button--primary[data-active="true"]`,
      ),
    ).toStrictEqual({});
  });
});
