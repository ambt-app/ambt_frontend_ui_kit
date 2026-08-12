import { describe, expect, it } from 'vitest';
import { checkboxClassNames } from '../classNames';
import { resolveCheckboxView } from '../logic';

describe('resolveCheckboxView', () => {
  it('defaults to unchecked and enabled', () => {
    const view = resolveCheckboxView({});

    expect(view.rootClassName).toBe(checkboxClassNames.root);
    expect(view.isChecked).toBe(false);
    expect(view.isDisabled).toBe(false);
  });

  it('applies the checked modifier', () => {
    const view = resolveCheckboxView({ checked: true });

    expect(view.rootClassName).toBe(`${checkboxClassNames.root} ${checkboxClassNames.checked}`);
    expect(view.isChecked).toBe(true);
  });

  it('applies the disabled modifier', () => {
    const view = resolveCheckboxView({ disabled: true });

    expect(view.rootClassName).toBe(`${checkboxClassNames.root} ${checkboxClassNames.disabled}`);
    expect(view.isDisabled).toBe(true);
  });

  it('appends the consumer className last', () => {
    const view = resolveCheckboxView({ checked: true, className: 'page-check' });

    expect(view.rootClassName).toBe(
      `${checkboxClassNames.root} ${checkboxClassNames.checked} page-check`,
    );
  });
});
