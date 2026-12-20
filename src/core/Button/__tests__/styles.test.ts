import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations, scssRuleIndex } from '../../../../test/scssRules';
import { buttonClassNames } from '../classNames';

const rules = readScssRules('src/core/Button/styles.scss');

const linkSelector = `.${buttonClassNames.link}`;
const link = scssDeclarations(rules, linkSelector);

/**
 * Рецепт текстовой кнопки прототипа (17 вхождений: «Восстановить» :354,
 * «Показать ещё» :401, «Отозвать» :953 и т. д.). jsdom стилей не применяет,
 * поэтому охраняем литералы исходника.
 */
describe('Button link styles', () => {
  it('набирает ссылку моно 11px капсом с трекингом 0.06em', () => {
    expect(link).toMatchObject({
      'font-family': 'var(--fm)',
      'font-size': '11px',
      'letter-spacing': '0.06em',
      'text-transform': 'uppercase',
    });
  });

  // В прототипе веса у ссылок нет (вес браузера, 400), и так же набраны
  // локальные ссылки профиля: базовые 600 кнопки кита сделали бы её жирнее.
  it('набирает ссылку весом 400, а не базовыми 600 кнопки', () => {
    expect(link).toMatchObject({ 'font-weight': '400' });
  });

  it('снимает со ссылки подложку, рамку и поля', () => {
    expect(link).toMatchObject({
      background: 'transparent',
      border: 'none',
      padding: '0',
    });
  });

  it.each<[keyof typeof buttonClassNames, string]>([
    ['toneDefault', 'var(--ink)'],
    ['toneAccent', 'var(--accT)'],
    ['toneMuted', 'var(--sub)'],
    ['toneDanger', 'var(--err)'],
  ])('красит %s в %s', (tone, color) => {
    expect(scssDeclarations(rules, `${linkSelector}.${buttonClassNames[tone]}`)).toStrictEqual({
      color,
    });
  });

  // Размеры задают кегль и поля той же специфичностью: ссылка, склеенная раньше
  // них, получила бы 12px и поля `--small` вместо своих.
  it('стоит после размеров и перебивает их кегль и поля', () => {
    const at = scssRuleIndex(rules, linkSelector);

    expect(at).toBeGreaterThan(scssRuleIndex(rules, `.${buttonClassNames.small}`));
    expect(at).toBeGreaterThan(scssRuleIndex(rules, `.${buttonClassNames.compact}`));
    expect(at).toBeGreaterThan(scssRuleIndex(rules, `.${buttonClassNames.large}`));
  });
});

/**
 * «Отмена» прототипа — 39 прозрачных кнопок с рамкой --line и текстом --sub
 * (:1256, :1273, :1286 …). Ни у одной нет ни веса, ни `style-hover`.
 */
describe('Button secondary styles', () => {
  const secondarySelector = `.${buttonClassNames.secondary}`;

  // Базовые 600 — вес основной кнопки: «Отмена» рядом с «Создать» набрана весом
  // браузера, и 600 делал бы её такой же тяжёлой, как действие.
  it('набирает вторичную кнопку весом 400, а не базовыми 600', () => {
    expect(scssDeclarations(rules, secondarySelector)).toMatchObject({ 'font-weight': '400' });
  });

  it('не отвечает на наведение ни подложкой, ни краской', () => {
    expect(
      rules.filter(
        (rule) => rule.selector.startsWith(secondarySelector) && rule.selector.includes(':hover'),
      ),
    ).toStrictEqual([]);
  });

  // Выбранное состояние в прототипе красится второй поверхностью: фильтр доски
  // `flt ? 'var(--s2)'`, «⋯» карточки `menuBg: on ? 'var(--s2)'`. `--accent`
  // там заливает только главное действие, и примесь акцента делала кнопку
  // похожей на приглушённую копию «Новой задачи» рядом.
  it('кладёт под нажатую кнопку вторую поверхность, а не акцент', () => {
    expect(
      scssDeclarations(rules, `${secondarySelector}[data-active="true"]:not(:disabled)`),
    ).toStrictEqual({ background: 'var(--s2)', color: 'var(--ink)' });
  });
});

/**
 * Прозрачности прототипа: девять недоступных кнопок — `.5` (:1742, :1744 …),
 * шесть в ожидании «◌ Глагол…» — `.7` (:1683, :1744, :1760, :1797, :1839, :1866).
 */
describe('Button disabled and busy opacity', () => {
  const root = `.${buttonClassNames.root}`;

  it.each([':disabled', '[aria-disabled="true"]'])(
    'гасит недоступную кнопку (%s) до .5',
    (state) => {
      expect(scssDeclarations(rules, `${root}${state}`)).toMatchObject({ opacity: '0.5' });
    },
  );

  // Занятая кнопка — ещё и `disabled`: у неё совпадают оба правила, и выиграть
  // обязано позднее, иначе она погаснет как недоступная.
  it('гасит занятую кнопку до .7 и перебивает правило недоступной порядком', () => {
    const busy = `${root}[aria-busy="true"]`;

    expect(scssDeclarations(rules, busy)).toMatchObject({ opacity: '0.7' });
    expect(rules.map((rule) => rule.selector).lastIndexOf(busy)).toBeGreaterThan(
      scssRuleIndex(rules, `${root}:disabled`),
    );
  });
});

/** «+ Колонка» (:1362, :1858) — вторичная кнопка с `border:var(--bw) dashed var(--line)`. */
describe('Button dashed styles', () => {
  // Только начертание: толщину и краску рамки держит вариант, и второе их
  // объявление здесь было бы копией токенов.
  it('меняет у рамки только начертание', () => {
    expect(scssDeclarations(rules, `.${buttonClassNames.dashed}`)).toStrictEqual({
      'border-style': 'dashed',
    });
  });

  // Базовое правило задаёт рамку сокращением `border: … solid …` той же
  // специфичности: пунктир, склеенный раньше, оно бы перебило.
  it('стоит после базового правила кнопки', () => {
    expect(scssRuleIndex(rules, `.${buttonClassNames.dashed}`)).toBeGreaterThan(
      scssRuleIndex(rules, `.${buttonClassNames.root}`),
    );
  });
});

/**
 * Compact — поля и зазор кадра TW-03.10 (мобильная шапка доски), остальное —
 * от Normal: кегль 13 и иконка 16 базовые.
 */
describe('Button compact size', () => {
  it('берёт поля 8 / 12 и зазор 6, без своего кегля', () => {
    expect(scssDeclarations(rules, `.${buttonClassNames.compact}`)).toStrictEqual({
      padding: '8px 12px',
      gap: '6px',
    });
  });

  // Кнопка-иконка обнуляет поля и зазор той же специфичностью — правило размера
  // должно стоять раньше, иначе квадрат получил бы поля Compact.
  it('стоит до кнопки-иконки', () => {
    expect(scssRuleIndex(rules, `.${buttonClassNames.compact}`)).toBeLessThan(
      scssRuleIndex(rules, `.${buttonClassNames.iconOnly}`),
    );
  });
});

/**
 * Touch (AMBT-155, WK-01.2): Normal с тач-целью 44 только ниже 768; кнопка-иконка
 * — квадрат 44. Своих полей и кегля нет — они Normal.
 */
describe('Button touch size', () => {
  const narrow = '@media (max-width: 767px)';

  it('grows to 44 below 768 and stays Normal above', () => {
    expect(scssDeclarations(rules, `${narrow} .${buttonClassNames.touch}`)).toStrictEqual({
      'min-height': '44px',
    });
    expect(scssDeclarations(rules, `.${buttonClassNames.touch}`)).toStrictEqual({});
    expect(
      scssDeclarations(rules, `${narrow} .${buttonClassNames.touch}.${buttonClassNames.iconOnly}`),
    ).toStrictEqual({ width: '44px', height: '44px' });
  });
});

/**
 * Composer (AMBT-635, кадры CH-4.5.x, 4.6.x): строка набора чата — 40, а ниже 768 — 44. Поля
 * `0 14`, кегль и вес — Normal (их размер не трогает); кнопка-иконка — квадрат 40 / 44.
 */
describe('Button composer size', () => {
  const narrow = '@media (max-width: 767px)';
  const composer = `.${buttonClassNames.composer}`;
  const iconOnly = `.${buttonClassNames.iconOnly}`;

  it('держит 40 и поля 0 14 шире 768', () => {
    expect(scssDeclarations(rules, composer)).toStrictEqual({
      'min-height': '40px',
      padding: '0 14px',
    });
    expect(scssDeclarations(rules, `${iconOnly}.${buttonClassNames.composer}`)).toStrictEqual({
      width: '40px',
      height: '40px',
    });
  });

  it('ниже 768 — тач-цель 44, кнопка-иконка — квадрат 44', () => {
    expect(scssDeclarations(rules, `${narrow} ${composer}`)).toStrictEqual({
      'min-height': '44px',
    });
    expect(
      scssDeclarations(rules, `${narrow} ${composer}.${buttonClassNames.iconOnly}`),
    ).toStrictEqual({ width: '44px', height: '44px' });
  });

  // Квадрат 40 кнопки-иконки и узкий 44 равны по специфичности (0-2-0): побеждает позже.
  it('узкое правило стоит после кнопки-иконки, поля — до неё', () => {
    expect(scssRuleIndex(rules, composer)).toBeLessThan(scssRuleIndex(rules, iconOnly));
    expect(
      scssRuleIndex(rules, `${narrow} ${composer}.${buttonClassNames.iconOnly}`),
    ).toBeGreaterThan(scssRuleIndex(rules, `${iconOnly}.${buttonClassNames.composer}`));
  });

  it('не меняет прежние размеры', () => {
    expect(scssDeclarations(rules, `${iconOnly}`)).toMatchObject({ width: '36px', height: '36px' });
    expect(scssDeclarations(rules, `${iconOnly}.${buttonClassNames.large}`)).toStrictEqual({
      width: '44px',
      height: '44px',
    });
  });
});

/** K-49: значок 13 и 15 сильнее значков `--small` и `--large`, спиннер не трогает. */
describe('Button icon size styles', () => {
  it.each([
    ['iconSize13', '13px'],
    ['iconSize15', '15px'],
  ] as const)('%s задаёт значку %s', (key, px) => {
    const selector = `.${buttonClassNames.root}.${buttonClassNames[key]} .${buttonClassNames.icon}`;
    expect(scssDeclarations(rules, selector)).toStrictEqual({ width: px, height: px });
  });
});

// «Показать ещё» панели уведомлений (NF-11.13): ссылка в пунктирной рамке.
describe('Button link dashed styles', () => {
  const selector = `.${buttonClassNames.link}.${buttonClassNames.dashed}`;

  it('рисует пунктир --line, радиус --rb и высоту 32 (на ≤ 767 — 44)', () => {
    expect(scssDeclarations(rules, selector)).toStrictEqual({
      'min-height': '32px',
      padding: '0 14px',
      border: 'var(--bw) dashed var(--line)',
      'border-radius': 'var(--rb)',
    });
    expect(scssDeclarations(rules, `@media (max-width: 767px) ${selector}`)).toStrictEqual({
      'min-height': '44px',
    });
  });

  it('стоит после правила ссылки, которое снимает рамку', () => {
    expect(scssRuleIndex(rules, selector)).toBeGreaterThan(
      scssRuleIndex(rules, `.${buttonClassNames.link}`),
    );
  });
});
