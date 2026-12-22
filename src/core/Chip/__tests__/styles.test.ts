import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations, scssRuleIndex } from '../../../../test/scssRules';
import { buttonClassNames } from '../../Button/classNames';
import { chipClassNames } from '../classNames';

const chipRules = readScssRules('src/core/Chip/styles.scss');
const buttonRules = readScssRules('src/core/Button/styles.scss');

/**
 * Кольцо фокуса — один орган на весь кит (прототип :1621). jsdom стилей не
 * применяет, поэтому охраняем литералы исходника: откат отступа на 1px иначе
 * оставил бы CI зелёным (ADR-032, решение 1).
 */
describe('Chip focus ring', () => {
  const ring = `.${chipClassNames.dismiss}:focus-visible`;
  const ringMd = `.${chipClassNames.md} .${chipClassNames.dismiss}:focus-visible`;
  const px = (value: string | undefined): number => Number.parseFloat(value ?? 'NaN');

  it('рисует кольцо 2px цветом кита, как базовая кнопка (прототип :1621)', () => {
    const { outline } = scssDeclarations(buttonRules, `.${buttonClassNames.root}:focus-visible`);

    expect(scssDeclarations(chipRules, ring).outline).toBe(outline);
    expect(outline).toBe('2px solid var(--accent)');
  });

  // AMBT-657: зона ✕ 24 выступает за поле чипа, а `overflow: clip` корня режет всё за padding box.
  // WebKit не знает `overflow-clip-margin`, поэтому кольцо ложится внутрь зоны, а не вокруг неё.
  it('держит кольцо sm внутри зоны ✕ и на тех же 4px вокруг иконки, что на 1.57', () => {
    const zone = px(scssDeclarations(chipRules, `.${chipClassNames.dismiss}`).width);
    const icon = px(scssDeclarations(chipRules, `.${chipClassNames.dismiss} svg`).width);
    const declared = scssDeclarations(chipRules, ring);
    const reach = px(declared['outline-offset']) + 2; // внешний край кольца от края зоны, наружу

    expect(declared['outline-offset']).toBe('-4px');
    expect(reach).toBeLessThanOrEqual(0);
    // 1.57: иконка 12 была элементом, кольцо 2px с отступом 2px → внешний край в 4px от иконки.
    expect((zone - icon) / 2 + reach).toBe(4);
  });

  it('ведёт кольцо md по краю зоны 24, внутри чипа 28', () => {
    const declared = scssDeclarations(chipRules, ringMd);

    expect(declared['outline-offset']).toBe('-2px');
    expect(px(declared['outline-offset']) + 2).toBeLessThanOrEqual(0);
  });

  it('не полагается на overflow-clip-margin: WebKit его не знает', () => {
    expect(scssDeclarations(chipRules, `.${chipClassNames.root}`)).not.toHaveProperty(
      'overflow-clip-margin',
    );
  });
});

/** Кадр CH-3.8.3: ушедший — пунктир тем же --line, без заливки, --sub; не погашенный чип. */
describe('Chip gone', () => {
  it('рисует рамку пунктиром, без заливки, цветом --sub (CH-3.8.3)', () => {
    expect(scssDeclarations(chipRules, `.${chipClassNames.gone}`)).toStrictEqual({
      'border-style': 'dashed',
      background: 'transparent',
      color: 'var(--sub)',
    });
  });

  it('не гасит чип: ни прозрачности, ни pointer-events', () => {
    const gone = scssDeclarations(chipRules, `.${chipClassNames.gone}`);

    expect(gone).not.toHaveProperty('opacity');
    expect(gone).not.toHaveProperty('pointer-events');
  });
});

describe('Chip dismissDisabled', () => {
  const selector = `.${chipClassNames.root}:not(.${chipClassNames.disabled}) .${chipClassNames.dismiss}:disabled`;

  it('гасит только крестик чипа, который сам не погашен', () => {
    expect(scssDeclarations(chipRules, selector)).toStrictEqual({
      opacity: '0.55',
      cursor: 'default',
      'pointer-events': 'none',
    });
  });

  it('прозрачность крестика совпадает с погашенным чипом', () => {
    expect(scssDeclarations(chipRules, selector).opacity).toBe(
      scssDeclarations(chipRules, `.${chipClassNames.disabled}`).opacity,
    );
  });
});

/**
 * AMBT-657, WCAG 2.5.8: зона нажатия ✕ — 24×24 при иконке 12×12. jsdom стилей не применяет,
 * поэтому охраняем литералы исходника.
 */
describe('Chip dismiss hit area', () => {
  const dismiss = scssDeclarations(chipRules, `.${chipClassNames.dismiss}`);

  it('даёт кнопке ✕ зону 24×24', () => {
    expect(dismiss.width).toBe('24px');
    expect(dismiss.height).toBe('24px');
  });

  it('оставляет иконку 12×12', () => {
    expect(scssDeclarations(chipRules, `.${chipClassNames.dismiss} svg`)).toStrictEqual({
      display: 'block',
      width: '12px',
      height: '12px',
    });
  });

  // Без компенсации высота sm выросла бы с 24,8 до 26: отрицательный отступ = (24 − 12) / 2.
  it('возвращает чипу sm прежнее место отступом −6px', () => {
    expect(dismiss.margin).toBe('-6px');
  });
});

/** AMBT-657, кадр DmModal «Кому»: высота 28, подпись 13, подложка --surface, поля 2px. */
describe('Chip size md', () => {
  const md = `.${chipClassNames.md}`;

  it('задаёт высоту 28, поля 2px и подложку --surface', () => {
    expect(scssDeclarations(chipRules, md)).toStrictEqual({
      height: '28px',
      padding: '0 2px',
      background: 'var(--surface)',
    });
  });

  it('набирает подпись 13px', () => {
    expect(scssDeclarations(chipRules, `${md} .${chipClassNames.label}`)['font-size']).toBe('13px');
  });

  // Кадр: чип вес не задаёт, в ambit.css у body его тоже нет — 400. У sm подпись 500.
  it('набирает подпись весом 400, как в кадре', () => {
    expect(scssDeclarations(chipRules, `${md} .${chipClassNames.label}`)['font-weight']).toBe(
      '400',
    );
    expect(scssDeclarations(chipRules, `.${chipClassNames.label}`)['font-weight']).toBe('500');
  });

  it('оставляет ✕ 24 без отрицательного отступа: он целиком в 28', () => {
    expect(scssDeclarations(chipRules, `${md} .${chipClassNames.dismiss}`)).toStrictEqual({
      margin: '0',
    });
  });

  // «Уже в беседе» кадра DmModal: чип без ✕ — справа 10 и подложка --s2.
  it('даёт чипу без ✕ поле справа 10 и подложку --s2', () => {
    expect(scssDeclarations(chipRules, `${md}.${chipClassNames.fixed}`)).toStrictEqual({
      'padding-right': '10px',
      background: 'var(--s2)',
    });
  });

  // Правила одной специфичности: порядок решает, кто победит. Ушедший без заливки (CH-3.8.3).
  it('оставляет ушедшего md без заливки: его правило идёт после md и fixed', () => {
    const gone = `${md}.${chipClassNames.gone}`;

    expect(scssDeclarations(chipRules, gone)).toStrictEqual({ background: 'transparent' });
    expect(scssRuleIndex(chipRules, gone)).toBeGreaterThan(scssRuleIndex(chipRules, md));
    expect(scssRuleIndex(chipRules, gone)).toBeGreaterThan(
      scssRuleIndex(chipRules, `${md}.${chipClassNames.fixed}`),
    );
  });

  // Подпись без аватара прижалась бы к краю: отступ 6 только у первой (без аватара) подписи.
  it('отступает подпись md без аватара на 6px и только её', () => {
    expect(
      scssDeclarations(chipRules, `${md} > .${chipClassNames.label}:first-child`),
    ).toStrictEqual({ 'margin-left': '6px' });
  });
});

/** Слот аватара не сжимается: инициалы в 24 не должны уезжать при длинной подписи. */
describe('Chip avatar slot', () => {
  it('держит слот в строке и не сжимает его', () => {
    expect(scssDeclarations(chipRules, `.${chipClassNames.avatar}`)).toStrictEqual({
      display: 'inline-flex',
      flex: 'none',
    });
  });
});
