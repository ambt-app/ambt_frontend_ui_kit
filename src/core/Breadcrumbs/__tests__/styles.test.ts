import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { breadcrumbsClassNames } from '../classNames';

const rules = readScssRules('src/core/Breadcrumbs/styles.scss');

/** Крошки (K-20; `WikiCrumbs.dc.html` :14–47). jsdom стилей не применяет. */
describe('Breadcrumbs styles', () => {
  it('набирает путь 12.5/1.4 цветом --sub в одну строку', () => {
    expect(scssDeclarations(rules, `.${breadcrumbsClassNames.root}`)).toMatchObject({
      color: 'var(--sub)',
      'font-size': '12.5px',
      'line-height': '1.4',
      'white-space': 'nowrap',
    });
    expect(scssDeclarations(rules, `.${breadcrumbsClassNames.list}`)).toMatchObject({
      display: 'flex',
      gap: '6px',
      'align-items': 'center',
    });
  });

  it('расширяет зону нажатия сегмента без роста зазора и режет его многоточием', () => {
    expect(scssDeclarations(rules, `.${breadcrumbsClassNames.link}`)).toMatchObject({
      margin: '0 -4px',
      padding: '2px 4px',
      'border-radius': 'var(--rb)',
      'text-overflow': 'ellipsis',
    });
  });

  it('красит текущую чернилами, открытую «…» — подложкой --s2, фокус — снаружи', () => {
    expect(scssDeclarations(rules, `.${breadcrumbsClassNames.current}`)).toMatchObject({
      color: 'var(--ink)',
    });
    expect(scssDeclarations(rules, `.${breadcrumbsClassNames.moreOpen}`)).toStrictEqual({
      background: 'var(--s2)',
    });
    expect(scssDeclarations(rules, `.${breadcrumbsClassNames.link}:focus-visible`)).toStrictEqual({
      outline: '2px solid var(--accent)',
      'outline-offset': '1px',
    });
  });

  // Звено держит зону нажатия полем -4 с обеих сторон, но последнее справа поля
  // не берёт: иначе выступало за список, и строка переполнялась на 4 (AMBT-105).
  it('не выпускает последнее звено за правый край строки', () => {
    expect(
      scssDeclarations(rules, `.${breadcrumbsClassNames.item}:last-child > :last-child`),
    ).toStrictEqual({ 'margin-right': '0' });
    expect(scssDeclarations(rules, `.${breadcrumbsClassNames.current}`)).toMatchObject({
      margin: '0 -4px',
    });
  });

  it('сжимает только последний сегмент', () => {
    expect(scssDeclarations(rules, `.${breadcrumbsClassNames.item}`)).toMatchObject({
      flex: 'none',
    });
    expect(scssDeclarations(rules, `.${breadcrumbsClassNames.item}:last-child`)).toStrictEqual({
      flex: '0 1 auto',
    });
  });
});
