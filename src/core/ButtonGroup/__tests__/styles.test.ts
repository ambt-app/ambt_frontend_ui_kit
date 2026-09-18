import { describe, expect, it } from 'vitest';
import { readScssRules, scssDeclarations } from '../../../../test/scssRules';
import { buttonGroupClassNames } from '../classNames';

const rules = readScssRules('src/core/ButtonGroup/styles.scss');
const rootSelector = `.${buttonGroupClassNames.root}`;

describe('ButtonGroup styles', () => {
  // Рамку, радиус и подложку держит группа, а не кнопки внутри: иначе на стыке
  // вышла бы двойная линия, а подложка красилась бы по частям.
  it('рисует общую рамку и радиус кнопочного семейства', () => {
    expect(scssDeclarations(rules, rootSelector)).toMatchObject({
      border: 'var(--bw) solid var(--line)',
      'border-radius': 'var(--rb)',
      display: 'inline-flex',
    });
  });

  // Без обрезки подложка наведения вылезала бы за скруглённый угол плашки.
  it('обрезает отклик кнопок общим радиусом', () => {
    expect(scssDeclarations(rules, rootSelector)).toMatchObject({ overflow: 'clip' });
  });

  // Та же вторая поверхность, что у нажатой одиночной кнопки.
  it('кладёт под применённую плашку вторую поверхность', () => {
    expect(scssDeclarations(rules, `${rootSelector}[data-active="true"]`)).toStrictEqual({
      background: 'var(--s2)',
    });
  });
});
