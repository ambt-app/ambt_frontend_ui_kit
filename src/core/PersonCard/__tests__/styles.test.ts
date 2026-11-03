import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { personCardClassNames as cls } from '../classNames';

const rules = readScssRules('src/core/PersonCard/styles.scss');

/** Карточка человека в панели flush (K-40, NF-16). jsdom стилей не применяет. */
describe('PersonCard styles', () => {
  it('держит шапку вне прокрутки, тело прокручивается', () => {
    expect(scssDeclarations(rules, `.${cls.root}`)).toMatchObject({
      height: '100%',
      'min-height': '0',
    });
    expect(scssDeclarations(rules, `.${cls.head}`)).toMatchObject({
      flex: 'none',
      padding: '26px 30px 0',
    });
    expect(scssDeclarations(rules, `.${cls.body}`)).toMatchObject({
      'overflow-y': 'auto',
      'overscroll-behavior': 'contain',
      padding: '20px 30px 24px',
      gap: '20px',
    });
  });

  it('кладёт сведения плашкой --s2 в две колонки, на 375 — в одну', () => {
    expect(scssDeclarations(rules, `.${cls.facts}`)).toMatchObject({
      'grid-template-columns': '1fr 1fr',
      gap: '12px 16px',
      padding: '14px 16px',
      background: 'var(--s2)',
      'border-radius': 'var(--rc)',
    });
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${cls.facts}`)).toStrictEqual({
      'grid-template-columns': '1fr',
    });
  });

  it('ставит строки задач 40 с линией сверху, на 375 — 44', () => {
    expect(scssDeclarations(rules, `.${cls.row}`)).toMatchObject({
      'min-height': '40px',
      'border-top': 'var(--bw) solid var(--line)',
    });
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${cls.row}`)).toStrictEqual({
      'min-height': '44px',
    });
  });

  it('на 375 сжимает поля и даёт «Закрыть» цель 44', () => {
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${cls.head}`)).toStrictEqual({
      padding: '16px 16px 0',
    });
    expect(scssDeclarations(rules, `@media (max-width: 767px) .${cls.close}`)).toStrictEqual({
      'min-height': '44px',
    });
  });

  it('рисует скелет блока полосами 14 с шагом 12 (NF-16.9)', () => {
    expect(scssDeclarations(rules, `.${cls.sectionSkeleton}`)).toMatchObject({
      gap: '12px',
      'padding-top': '10px',
    });
    expect(scssDeclarations(rules, `.${cls.sectionBar}`)).toMatchObject({
      height: '14px',
      'border-radius': 'var(--ri)',
      background: 'var(--s2)',
    });
  });
});
