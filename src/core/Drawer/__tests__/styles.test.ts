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
  it('ставит ряд над заголовком по центру с шагом 10 и отступом 14 (TaskDrawer, :1084)', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.overline}`)).toStrictEqual({
      display: 'flex',
      gap: '10px',
      'align-items': 'center',
      'margin-bottom': '14px',
    });
  });

  // AMBT-223: «Закрыть ✕» как у шторок сущности (K-48) — 0.06em и цель 44 на 375;
  // ряд с меткой «AI» на телефоне — шаг 8 (TaskDrawer, olGap).
  it('набирает «Закрыть» трекингом 0.06em и даёт цель 44 на ≤ 767', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.close}`)).toMatchObject({
      'font-family': 'var(--fm)',
      'font-size': '11px',
      'letter-spacing': '0.06em',
      'text-transform': 'uppercase',
    });
    expect(scssDeclarations(rules, `${MOBILE} .${drawerClassNames.close}`)).toStrictEqual({
      'min-width': '44px',
      'min-height': '44px',
    });
  });

  it('сужает ряд с меткой «AI» на ≤ 767 до 8', () => {
    expect(
      scssDeclarations(rules, `${MOBILE} .${drawerClassNames.overline}:has(.ambt-badge)`),
    ).toStrictEqual({ gap: '8px' });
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

  // Часть шага до содержимого несёт верхнее поле тела (место под выступ
  // `InlineEdit`), поэтому поле тела — шаг минус это поле, а не сам шаг.
  const bodyGutter = Number.parseFloat(
    scssDeclarations(rules, `.${drawerClassNames.body}`).padding ?? '0',
  );

  // От текста названия до тела: поле 3 + рамка 1 + нижнее поле 12 (:1099). Поле
  // правки в `heading` с полями `-4` даёт от своей рамки 16 − 4 = 12 (:1096).
  it('держит от текста заголовка до тела 16 (прототип :1099: 3 + 1 + 12)', () => {
    expect(
      scssDeclarations(rules, `.${drawerClassNames.headerOverline} + .${drawerClassNames.body}`),
    ).toStrictEqual({ 'margin-top': `calc(16px - ${bodyGutter}px)` });
  });

  // Без overline шапка — шапка шторки «Организация» (:823), её потребляет профиль.
  it('оставляет шапку без overline прежней', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.header}`)).toMatchObject({
      display: 'flex',
      gap: '12px',
      'align-items': 'flex-start',
    });
    expect(scssDeclarations(rules, `.${drawerClassNames.body}`).margin).toMatch(
      new RegExp(`^calc\\(14px - ${bodyGutter}px\\) `),
    );
  });
});

describe('Drawer footer styles', () => {
  const footer = scssDeclarations(rules, `.${drawerClassNames.actions}`);

  // Набор свойств строгий: лишнее свойство без строки прототипа — отступление, и
  // его решает владелец (ADR-032, решение 3). Перенос — такое отступление от
  // :1133, принятое 11.09 по рецепту подвала гарда (:1188).
  it('ставит подвал рядом: шаг 10, по центру, кнопки справа, не сжимается, переносится (прототип :1133, :1188)', () => {
    expect(footer).toStrictEqual({
      display: 'flex',
      'flex-shrink': '0',
      'flex-wrap': 'wrap',
      gap: '10px',
      'align-items': 'center',
      'justify-content': 'flex-end',
      'margin-top': '18px',
      padding: '16px 0 26px',
      'border-top': '1px solid var(--line)',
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

  it('держит в левой группе тот же ряд, что у подвала (прототип :1133, :1188)', () => {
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

/** Полоса над подвалом (`dock`): поле комментария шторки задачи, кадры NF-07.1…07.4. */
describe('Drawer dock styles', () => {
  const dockRules = rules.filter((rule) => rule.selector.endsWith(`.${drawerClassNames.dock}`));

  // Во всю ширину панели, линия --bw сверху, поля кадра: 12 и 30, на 375 — 10 и 16.
  it('spans the panel with the paddings of the frame', () => {
    expect(dockRules.map((rule) => [rule.selector, rule.declarations])).toEqual([
      [
        `.${drawerClassNames.dock}`,
        {
          position: 'relative',
          'flex-shrink': '0',
          margin: '0 -30px',
          padding: '12px 30px',
          'border-top': 'var(--bw) solid var(--line)',
        },
      ],
      [
        `@media (max-width: 767px) .${drawerClassNames.dock}`,
        { margin: '0 -16px', padding: '10px 16px' },
      ],
    ]);
  });

  // Подвал сразу под полосой — без своего отступа сверху.
  it('glues the footer to the dock', () => {
    expect(
      scssDeclarations(rules, `.${drawerClassNames.dock} + .${drawerClassNames.actions}`),
    ).toStrictEqual({ 'margin-top': '0' });
  });
});

/** Шторка слева (K-31; `WikiScreen.dc.html` :55, WK-03.4). */
describe('Drawer left styles', () => {
  it('прижимает панель 320 к краю рейла с рамкой справа и зеркалит кадры', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.layerLeft}`)).toStrictEqual({
      '--ovDir': '-1',
      'justify-content': 'flex-start',
    });
    expect(
      scssDeclarations(rules, `.${drawerClassNames.layerLeft} > .${drawerClassNames.panel}`),
    ).toStrictEqual({
      width: 'min(320px, 100%)',
      'border-right': 'var(--bw) solid var(--line)',
      'border-left': '0',
    });
  });

  it('даёт раскладке DrawerContent поля панели только вне обычной панели', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.content}`)).toMatchObject({
      display: 'flex',
      'flex-direction': 'column',
      'min-height': '0',
      padding: '26px 30px 0',
    });
    expect(
      scssDeclarations(
        rules,
        `.${drawerClassNames.panel}:not(.${drawerClassNames.panelFlush}) > .${drawerClassNames.content}`,
      ),
    ).toStrictEqual({ padding: '0' });
    expect(
      scssDeclarations(rules, `@media (max-width: 767px) .${drawerClassNames.content}`),
    ).toStrictEqual({ padding: '20px 16px 0' });
  });

  it('сужает панель справа до 440 (K-42), а до 767 отдаёт ей всю ширину', () => {
    const narrow = `.${drawerClassNames.layerNarrow} > .${drawerClassNames.panel}`;
    expect(scssDeclarations(rules, narrow)).toStrictEqual({ width: 'min(440px, 100%)' });
    // Окно 481–767: шторка уже без рамки слева, полосы раздела быть не должно (ревью #122).
    expect(scssDeclarations(rules, `@media (max-width: 767px) ${narrow}`)).toStrictEqual({
      width: '100%',
    });
  });

  it('снимает поля панели без шапки кита позже мобильного правила', () => {
    expect(scssDeclarations(rules, `.${drawerClassNames.panelFlush}`)).toStrictEqual({
      padding: '0',
    });
    expect(scssRuleIndex(rules, `.${drawerClassNames.panelFlush}`)).toBeGreaterThan(
      scssRuleIndex(rules, `@media (max-width: 767px) .${drawerClassNames.panel}`),
    );
  });
});

/** Кадры въезда зеркалит `--ovDir`: 1 у всех оверлеев, −1 у шторки слева. */
describe('overlay keyframes direction', () => {
  const keyframes = readScssRules('src/styles/animations.scss');
  const layout = readScssRules('src/styles/layout.scss');

  it('умножает горизонтальные сдвиги на --ovDir, по умолчанию 1', () => {
    expect(scssDeclarations(layout, ':root')).toMatchObject({ '--ovDir': '1' });
    expect(scssDeclarations(keyframes, '@keyframes omTool from')).toMatchObject({
      transform: 'translateX(calc(32px * var(--ovDir)))',
    });
    expect(scssDeclarations(keyframes, '@keyframes omOvOutFrost to')).toMatchObject({
      transform: 'translateX(calc(28px * var(--ovDir)))',
    });
  });
});
