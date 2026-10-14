import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations, scssRuleIndex } from '../../../../test/scssRules';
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

  // Подвал листа формы (WikiModal sheet, WK-21.3, AMBT-143) — только вариантом:
  // базовый подвал листа остаётся с кнопками справа (ConfirmModal, WK-29.3).
  it('делит ширину между кнопками в листе только у варианта fill', () => {
    const sheet = '@media (max-width: 767px)';
    expect(scssDeclarations(rules, `${sheet} .${modalClassNames.actionsFill}`)).toStrictEqual({
      'flex-wrap': 'nowrap',
      padding: '12px 16px 16px',
      'border-top': 'var(--bw) solid var(--line)',
    });
    expect(
      scssDeclarations(
        rules,
        `${sheet} .${modalClassNames.actionsFill} > .${buttonClassNames.root}`,
      ),
    ).toStrictEqual({ flex: '1 1 0', 'min-width': '0', 'min-height': '44px' });
    expect(scssDeclarations(rules, `${sheet} .${modalClassNames.actions}`)).toStrictEqual({});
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

const MOBILE = '@media (max-width: 767px)';
const DESKTOP = '@media (min-width: 768px)';

/**
 * Ширины оси `size` — ширина СОДЕРЖИМОГО прототипа (решение владельца 15.09, В-1):
 * панель прототипа без `box-sizing`, и снаружи она шире на поля 26 × 2 и рамку.
 * В макете — 494 при 440 и 534 при 480.
 */
describe('Modal widths', () => {
  it.each([
    ['sizeNarrow', 420],
    ['sizeDefault', 440],
    ['sizeMedium', 480],
    ['sizeWide', 560],
  ] as const)('%s — %ipx содержимого плюс поля и рамка', (size, content) => {
    expect(scssDeclarations(rules, `.${modalClassNames[size]}`)).toStrictEqual({
      width: `min(${content}px + 2 * 26px + 2 * var(--bw), 100vw - 32px)`,
    });
  });

  // Лист снизу во всю ширину при любой ступени — новая не должна остаться узкой.
  it('растягивает на листе и новую ступень', () => {
    expect(scssDeclarations(rules, `${MOBILE} .${modalClassNames.sizeMedium}`)).toMatchObject({
      width: '100%',
    });
  });
});

describe('Modal header styles', () => {
  // Заголовок и мета «Новой задачи» и «Колонок доски» — по базовой линии (:1231, :1346).
  it('ставит заголовок, мету и «Закрыть» в ряд по базовой линии', () => {
    expect(scssDeclarations(rules, `.${modalClassNames.header}`)).toMatchObject({
      display: 'flex',
      gap: '12px',
      'align-items': 'baseline',
      padding: '24px 26px 0',
    });
    expect(scssDeclarations(rules, `.${modalClassNames.heading}`)).toStrictEqual({
      flex: '1 1 auto',
      'min-width': '0',
    });
  });

  // Полоска на 12, содержимое с 30 (:1265, :2292): ручка-кнопка 26 + 4.
  it('поднимает шапку листа до 30px от верха панели', () => {
    const grabber = scssDeclarations(rules, `.${modalClassNames.grabber}`).padding ?? '';
    const [top = 0, , bottom = 0] = grabber.split(' ').map((part) => Number.parseFloat(part));
    const handle = Number.parseFloat(
      scssDeclarations(rules, `.${modalClassNames.handle}`).height ?? '0',
    );
    const headerTop = Number.parseFloat(
      scssDeclarations(rules, `.${modalClassNames.header} ${MOBILE}`)['padding-top'] ?? '24',
    );

    expect(top).toBe(12);
    expect(top + handle + bottom + headerTop).toBe(30);
  });

  it('набирает мету моно 11.5 приглушённым, на лимите — `--warn` (:1233, :1853)', () => {
    expect(scssDeclarations(rules, `.${modalClassNames.meta}`)).toStrictEqual({
      flex: 'none',
      color: 'var(--sub)',
      'font-family': 'var(--fm)',
      'font-size': '11.5px',
      'white-space': 'nowrap',
    });
    expect(scssDeclarations(rules, `.${modalClassNames.metaWarning}`)).toStrictEqual({
      color: 'var(--warn)',
    });
  });

  // «Закрыть ×» листа A2 (:1677), решение владельца 15.09 (В-2). Набор живёт в
  // модификаторе: без подписи крестик остаётся прежним знаком кита, иначе
  // минорное обновление меняло бы шапку у всех потребителей.
  it('набирает подпись «Закрыть» по A2: `--fl` 10.5, трекинг 0.1em, капс', () => {
    expect(scssDeclarations(rules, `.${modalClassNames.closeText}`)).toMatchObject({
      'font-family': 'var(--fl)',
      'font-size': '10.5px',
      'font-weight': 'var(--flw)',
      'letter-spacing': '0.1em',
      'text-transform': 'uppercase',
    });
    // Модификатор ниже базового правила: при равной специфичности решает порядок.
    expect(scssRuleIndex(rules, `.${modalClassNames.closeText}`)).toBeGreaterThan(
      scssRuleIndex(rules, `.${modalClassNames.close}`),
    );
  });

  it('оставляет кнопку без подписи прежним знаком: своего набора у неё нет', () => {
    const close = scssDeclarations(rules, `.${modalClassNames.close}`);

    expect(close).toMatchObject({ color: 'var(--sub)', cursor: 'pointer' });
    expect(close['font-family']).toBeUndefined();
    expect(close['font-size']).toBeUndefined();
    expect(close['text-transform']).toBeUndefined();
  });

  // Погашенный на время запроса — как «Отмена» на отправке (:1744, :1760, :1797, :1866).
  it('гасит «Закрыть» до .5 и снимает с него потемнение под курсором', () => {
    expect(scssDeclarations(rules, `.${modalClassNames.close}:disabled`)).toStrictEqual({
      cursor: 'default',
      opacity: '0.5',
    });
    expect(scssRuleIndex(rules, `.${modalClassNames.close}:hover`)).toBe(-1);
    expect(scssDeclarations(rules, `.${modalClassNames.close}:hover:not(:disabled)`)).toStrictEqual(
      { color: 'var(--ink)' },
    );
  });
});

describe('Modal description styles', () => {
  // Решение владельца 15.09 (В-3): 13.5/1.5 `--sub` (:1184, :1217, :1297), зазор 10.
  it('набирает описание 13.5/1.5 приглушённым', () => {
    expect(scssDeclarations(rules, `.${modalClassNames.description}`)).toStrictEqual({
      margin: '0',
      color: 'var(--sub)',
      'font-size': '13.5px',
      'line-height': '1.5',
    });
  });

  it('ставит описание в 10px от заголовка вместо 18 у форм', () => {
    expect(scssDeclarations(rules, `.${modalClassNames.body}`).padding).toBe('18px 26px 24px');
    expect(scssDeclarations(rules, `.${modalClassNames.bodyDescribed}`)).toStrictEqual({
      'padding-top': '10px',
    });
    // Модификатор ниже базового правила: при равной специфичности решает порядок.
    expect(scssRuleIndex(rules, `.${modalClassNames.bodyDescribed}`)).toBeGreaterThan(
      scssRuleIndex(rules, `.${modalClassNames.body}`),
    );
  });

  // До содержимого за описанием 16 (:1184); последним — отступа нет, шаг держит подвал.
  it('отделяет содержимое за описанием на 16px', () => {
    expect(
      scssDeclarations(rules, `.${modalClassNames.description}:not(:last-child)`),
    ).toStrictEqual({ 'margin-bottom': '16px' });
  });
});

describe('Modal busy styles', () => {
  // B6 :1758, F4 :1795, H2 :1864 — заголовок `.8`, поля гаснут своим `disabled`.
  it('приглушает заголовок до .8', () => {
    expect(
      scssDeclarations(rules, `.${modalClassNames.busy} .${modalClassNames.title}`),
    ).toStrictEqual({ opacity: '0.8' });
  });

  // Мелкий `--sub` и `--warn` держат на `--sfM` ровно порог, `.8` роняет их ниже
  // 4.5:1 (ADR-034). Сторож контраста прозрачность не видит — держит этот тест.
  it.each(['heading', 'subtitle', 'meta', 'description'] as const)(
    'не приглушает мелкий текст: %s',
    (part) => {
      expect(scssRuleIndex(rules, `.${modalClassNames.busy} .${modalClassNames[part]}`)).toBe(-1);
    },
  );

  it('не приглушает тело — поля в нём гаснут сами', () => {
    expect(scssRuleIndex(rules, `.${modalClassNames.busy} .${modalClassNames.body}`)).toBe(-1);
  });
});

/** Состояние «тело прокручивается» — лист A2 (:1677–1682), только у диалога по центру. */
describe('Modal overflow styles', () => {
  const overflow = `${DESKTOP} .${modalClassNames.overflow}`;

  it('даёт шапке 18/26 и рамку снизу', () => {
    expect(scssDeclarations(rules, `${overflow} .${modalClassNames.header}`)).toStrictEqual({
      padding: '18px 26px',
      'border-bottom': 'var(--bw) solid var(--line)',
    });
  });

  // Правило «подвал есть — нижнего поля у тела нет» весит 0,3,0: перебить его
  // можно только селектором не короче.
  it('даёт телу 16/26 селектором, который перебивает снятое нижнее поле', () => {
    expect(
      scssDeclarations(rules, `${overflow} .${modalClassNames.panel} .${modalClassNames.body}`),
    ).toStrictEqual({ padding: '16px 26px' });
  });

  it('даёт подвалу 14/26 и рамку сверху', () => {
    expect(scssDeclarations(rules, `${overflow} .${modalClassNames.actions}`)).toStrictEqual({
      padding: '14px 26px',
      'border-top': 'var(--bw) solid var(--line)',
    });
  });

  // Затухание в `--sfM`, а не в `--surface` A2: панель модалки лежит на `--sfM`.
  it('кладёт внизу затухание 36px в `--sfM` и гасит его в конце прокрутки', () => {
    expect(scssDeclarations(rules, `${overflow} .${modalClassNames.scroll}::after`)).toMatchObject({
      bottom: '0',
      height: '36px',
      background: 'linear-gradient(180deg, transparent, var(--sfM))',
      'pointer-events': 'none',
    });
    expect(
      scssDeclarations(
        rules,
        `${DESKTOP} .${modalClassNames.overflowEnd} .${modalClassNames.scroll}::after`,
      ),
    ).toStrictEqual({ opacity: '0' });
  });

  // У листа прокручивается шапка вместе с телом: рамок и полей A2 там нет.
  it('не трогает лист снизу', () => {
    expect(
      rules.filter(
        (rule) =>
          rule.selector.includes(modalClassNames.overflow) && !rule.selector.startsWith(DESKTOP),
      ),
    ).toStrictEqual([]);
  });
});
