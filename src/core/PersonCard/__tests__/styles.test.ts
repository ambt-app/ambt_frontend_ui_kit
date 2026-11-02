import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { personCardClassNames } from '../classNames';

const rules = readScssRules('src/core/PersonCard/styles.scss');

/** Карточка человека в панели `flush` (ADR-074, решение 9). jsdom стилей не применяет. */
describe('PersonCard styles', () => {
  it('берёт поля панели шторки: 26 30, на 375 — 20 16', () => {
    expect(scssDeclarations(rules, `.${personCardClassNames.root}`)).toMatchObject({
      height: '100%',
      'min-height': '0',
      padding: '26px 30px 0',
    });
    expect(
      scssDeclarations(rules, `@media (max-width: 767px) .${personCardClassNames.root}`),
    ).toStrictEqual({ padding: '20px 16px 0' });
  });

  // Ревью #123: панель flush не прокручивается — прокрутка под «Закрыть».
  it('прокручивает всё под «Закрыть», а кнопку оставляет на экране', () => {
    expect(scssDeclarations(rules, `.${personCardClassNames.scroll}`)).toMatchObject({
      flex: '1 1 auto',
      'min-height': '0',
      'overflow-y': 'auto',
      'overscroll-behavior': 'contain',
    });
    expect(scssDeclarations(rules, `.${personCardClassNames.top}`)).toMatchObject({ flex: 'none' });
  });

  it('набирает имя заголовком шторки', () => {
    expect(scssDeclarations(rules, `.${personCardClassNames.name}`)).toMatchObject({
      'font-family': 'var(--fd)',
      'font-size': 'calc(19px * var(--fdx))',
      'font-weight': 'var(--fwd)',
    });
  });

  it('ставит подпись сведения над значением на 375', () => {
    expect(scssDeclarations(rules, `.${personCardClassNames.fact}`)).toMatchObject({
      'grid-template-columns': '120px minmax(0, 1fr)',
    });
    expect(
      scssDeclarations(rules, `@media (max-width: 767px) .${personCardClassNames.fact}`),
    ).toStrictEqual({ 'grid-template-columns': 'minmax(0, 1fr)', gap: '2px' });
  });
});
