import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations, scssRuleIndex } from '../../../../test/scssRules';
import { buttonClassNames } from '../../Button/classNames';
import { drawerClassNames } from '../classNames';

const rules = readScssRules('src/core/Drawer/styles.scss');
const MOBILE = '@media (max-width: 767px)';

/**
 * Шапка и подвал шторки по прототипу: карточка задачи :1082–1139, шторка
 * «Организация» :823. jsdom стилей не применяет, поэтому охраняем литералы
 * исходника: откат числа иначе оставил бы CI зелёным (ADR-032, решение 1).
 */
describe('Drawer header styles', () => {
  it('ставит ряд над заголовком по центру с шагом 12 и отступом 14 (прототип :1084)', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.overline}`)).toStrictEqual({
      display: 'flex',
      gap: '12px',
      'align-items': 'center',
      'margin-bottom': '14px',
    });
  });

  it('уводит «Закрыть» к правому краю ряда (прототип :1093)', () => {
    expect(
      scssDeclarations(rules, `.${drawerClassNames.overline} > .${drawerClassNames.close}`),
    ).toStrictEqual({ 'margin-left': 'auto' });
  });

  it('отдаёт заголовку под рядом всю ширину', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.headerOverline}`)).toStrictEqual({
      display: 'block',
    });
  });

  it('держит от заголовка до тела 12 (прототип :1099)', () => {
    expect(
      scssDeclarations(rules, `.${drawerClassNames.headerOverline} + .${drawerClassNames.body}`),
    ).toStrictEqual({ 'margin-top': '12px' });
  });

  // Без overline шапка — шапка шторки «Организация» (:823), её потребляет профиль.
  it('оставляет шапку без overline прежней', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.header}`)).toMatchObject({
      display: 'flex',
      gap: '12px',
      'align-items': 'flex-start',
    });
    expect(scssDeclarations(rules, `.${drawerClassNames.body}`)['margin-top']).toBe('14px');
  });
});

describe('Drawer footer styles', () => {
  const footer = scssDeclarations(rules, `.${drawerClassNames.actions}`);

  it('ставит подвал рядом: шаг 10, по центру, кнопки справа, не сжимается (прототип :1133)', () => {
    expect(footer).toMatchObject({
      display: 'flex',
      'flex-shrink': '0',
      'flex-wrap': 'wrap',
      gap: '10px',
      'align-items': 'center',
      'justify-content': 'flex-end',
    });
  });

  it('отбивает подвал от тела отступом 18 и рамкой 1px (прототип :1133)', () => {
    expect(footer).toMatchObject({
      'margin-top': '18px',
      'border-top': '1px solid var(--line)',
    });
  });

  it('держит поля 16 сверху и поле панели снизу: 26, на мобиле 20 (orgPad, :2827)', () => {
    const mobile = `${MOBILE} .${drawerClassNames.actions}`;

    expect(footer.padding).toBe('16px 0 26px');
    expect(scssDeclarations(rules, mobile)).toStrictEqual({ 'padding-bottom': '20px' });
    // Специфичность у правил одна: мобильное обязано стоять после базового.
    expect(scssRuleIndex(rules, mobile)).toBeGreaterThan(
      scssRuleIndex(rules, `.${drawerClassNames.actions}`),
    );
  });

  it('держит в левой группе тот же ряд, что у подвала (прототип :1133)', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.actionsStart}`)).toStrictEqual({
      display: 'flex',
      'flex-wrap': 'wrap',
      gap: '10px',
      'align-items': 'center',
    });
  });

  it('отдаёт распорке всё свободное место (прототип :1136)', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.actionsSpacer}`)).toStrictEqual({
      flex: '1',
    });
  });

  // Роль «ссылка в подвале диалога» (K8): 0.08em и 8px 0 против строчных 0.06em
  // и 0. Селектор собран из имён ядра: переименуй класс ссылки или группы — тест
  // упадёт, а не останется правило, которое ничего не находит.
  it('даёт ссылке в левой группе трекинг 0.08em и поля 8px 0 (прототип :1134)', () => {
    expect(
      scssDeclarations(rules, `.${drawerClassNames.actionsStart} .${buttonClassNames.link}`),
    ).toStrictEqual({
      padding: '8px 0',
      'letter-spacing': '0.08em',
    });
  });
});
