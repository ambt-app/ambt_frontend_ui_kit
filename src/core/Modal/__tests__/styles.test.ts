import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { buttonClassNames } from '../../Button/classNames';
import { modalClassNames } from '../classNames';

const rules = readScssRules('src/core/Modal/styles.scss');

/**
 * Подвал модалки по прототипу (гард :1188–1192, профиль :1035, :1069, :1300).
 * jsdom стилей не применяет, поэтому охраняем литералы исходника: откат числа
 * иначе оставил бы CI зелёным (ADR-032, решение 1).
 */
describe('Modal footer styles', () => {
  it('ставит подвал рядом с шагом 10, по центру, с переносом и кнопками справа (прототип :1188)', () => {
    expect(scssDeclarations(rules, `.${modalClassNames.actions}`)).toMatchObject({
      display: 'flex',
      'flex-wrap': 'wrap',
      gap: '10px',
      'align-items': 'center',
      'justify-content': 'flex-end',
    });
  });

  it('держит в левой группе тот же ряд, что у подвала (прототип :1188)', () => {
    expect(scssDeclarations(rules, `.${modalClassNames.actionsStart}`)).toStrictEqual({
      display: 'flex',
      'flex-wrap': 'wrap',
      gap: '10px',
      'align-items': 'center',
    });
  });

  it('отдаёт распорке всё свободное место (прототип :1190)', () => {
    expect(scssDeclarations(rules, `.${modalClassNames.actionsSpacer}`)).toStrictEqual({
      flex: '1',
    });
  });

  // Роль «ссылка в подвале диалога» (K8): 0.08em и 8px 0 против строчных 0.06em
  // и 0. Селектор собран из имён ядра: переименуй класс ссылки или группы — тест
  // упадёт, а не останется правило, которое ничего не находит.
  it('даёт ссылке в левой группе трекинг 0.08em и поля 8px 0 (прототип :1189)', () => {
    expect(
      scssDeclarations(rules, `.${modalClassNames.actionsStart} .${buttonClassNames.link}`),
    ).toStrictEqual({
      padding: '8px 0',
      'letter-spacing': '0.08em',
    });
  });
});
