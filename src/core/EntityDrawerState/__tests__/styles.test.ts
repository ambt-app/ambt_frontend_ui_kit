import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import {
  entityDrawerStateClassNames as cls,
  entityDrawerFrameClassNames as frame,
} from '../classNames';

const rules = readScssRules('src/core/EntityDrawerState/styles.scss');

/** Состояние в панели flush (K-43, EntityDrawer). jsdom стилей не применяет. */
describe('EntityDrawerState styles', () => {
  it('прокручивает тело под шапкой с «Закрыть» в высоту панели', () => {
    expect(scssDeclarations(rules, `.${cls.root}`)).toMatchObject({
      height: '100%',
      'min-height': '0',
    });
    expect(scssDeclarations(rules, `.${cls.head}`)).toMatchObject({
      flex: 'none',
      padding: '26px 30px 0',
    });
    expect(scssDeclarations(rules, `.${cls.body}`)).toMatchObject({
      flex: '1 1 auto',
      'min-height': '0',
      padding: '20px 30px 24px',
      'overflow-y': 'auto',
      'overscroll-behavior': 'contain',
    });
  });

  it('рисует панель по K-43: --surface, рамка, радиус --rc, поля 48 24', () => {
    expect(scssDeclarations(rules, `.${cls.panel}`)).toMatchObject({
      padding: '48px 24px',
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rc)',
      background: 'var(--surface)',
    });
    expect(scssDeclarations(rules, `.${cls.icon}`)).toMatchObject({
      width: '24px',
      color: 'var(--sub)',
    });
    expect(scssDeclarations(rules, `.${cls.title}`)).toMatchObject({
      'font-size': '14px',
      'font-weight': '600',
    });
    expect(scssDeclarations(rules, `.${cls.text}`)).toMatchObject({
      'font-size': '13px',
      color: 'var(--sub)',
    });
  });

  it('на 375 сжимает поля и даёт «Закрыть» цель 44', () => {
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${cls.head}`)).toStrictEqual({
      padding: '16px 16px 0',
    });
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${cls.close}`)).toStrictEqual({
      'min-height': '44px',
    });
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${cls.body}`)).toStrictEqual({
      padding: '16px 16px 24px',
    });
  });
});

/** Рама шторки сущности и её сведения (K-48; NF-15, WK-32). */
describe('EntityDrawerFrame styles', () => {
  it('держит шапку и тело заодно с состоянием', () => {
    for (const [own, shared] of [
      [frame.head, cls.head],
      [frame.body, cls.body],
    ]) {
      expect(scssDeclarations(rules, `.${own}`)).toStrictEqual(
        scssDeclarations(rules, `.${shared}`),
      );
    }
  });

  // «Закрыть ✕» — Button link muted кита (рецепт ссылки — в стилях кнопки);
  // у рамы только отступ 4, наведение --ink и цель 44.
  it('ставит «Закрыть» кнопки-ссылки вровень с надзаголовком и даёт цель 44', () => {
    const close = `.ambt-button.${frame.close}`;
    expect(scssDeclarations(rules, close)).toStrictEqual({
      'align-items': 'flex-start',
      'padding-top': '4px',
    });
    expect(scssDeclarations(rules, `${close}:hover`)).toStrictEqual({ color: 'var(--ink)' });
    expect(scssDeclarations(rules, `@media (max-width: 767px) ${close}`)).toMatchObject({
      'min-height': '44px',
    });
  });

  it('набирает заголовок 19/1.35 --fd с переносом длинного', () => {
    expect(scssDeclarations(rules, `.${frame.title}`)).toMatchObject({
      margin: '0',
      'font-family': 'var(--fd)',
      'font-size': 'calc(19px * var(--fdx))',
      'font-weight': 'var(--fwd)',
      'line-height': '1.35',
      'overflow-wrap': 'anywhere',
      'text-wrap': 'pretty',
    });
    for (const line of [frame.overline, frame.meta]) {
      expect(scssDeclarations(rules, `.${line}`)).toMatchObject({
        color: 'var(--sub)',
        'font-size': '12.5px',
      });
    }
  });

  it('снимает поля и прокрутку у состояния внутри рамы', () => {
    expect(scssDeclarations(rules, `.${cls.inline} .${cls.head}`)).toMatchObject({
      padding: '0',
      'margin-bottom': '20px',
    });
    expect(scssDeclarations(rules, `.${cls.inline} .${cls.body}`)).toMatchObject({
      padding: '0',
      overflow: 'visible',
    });
  });
});
