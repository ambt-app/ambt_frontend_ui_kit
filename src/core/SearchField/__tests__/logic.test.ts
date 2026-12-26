import { describe, expect, it } from 'vitest';
import { searchFieldClassNames as c } from '../classNames';
import { resolveSearchFieldView } from '../logic';

describe('resolveSearchFieldView', () => {
  it('по умолчанию md без очистки', () => {
    const view = resolveSearchFieldView({});

    expect(view.rootClassName).toBe(c.root);
    expect(view.showClear).toBe(false);
  });

  it('sm добавляет модификатор', () => {
    expect(resolveSearchFieldView({ size: 'sm' }).rootClassName).toBe(`${c.root} ${c.sm}`);
  });

  it('очистка — только когда есть обработчик и текст', () => {
    expect(resolveSearchFieldView({ clearable: true, hasValue: true }).showClear).toBe(true);
    expect(resolveSearchFieldView({ clearable: true, hasValue: false }).showClear).toBe(false);
    expect(resolveSearchFieldView({ clearable: false, hasValue: true }).showClear).toBe(false);
  });

  it('погашенное поле очистки не показывает', () => {
    const view = resolveSearchFieldView({ clearable: true, hasValue: true, disabled: true });

    expect(view.showClear).toBe(false);
    expect(view.isDisabled).toBe(true);
    expect(view.rootClassName).toContain(c.disabled);
  });

  it('класс потребителя в конце', () => {
    expect(resolveSearchFieldView({ className: 'panel__q' }).rootClassName).toBe(
      `${c.root} panel__q`,
    );
  });
});
