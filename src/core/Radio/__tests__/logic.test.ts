import { describe, expect, it } from 'vitest';
import { radioClassNames } from '../classNames';
import { resolveRadioView } from '../logic';

describe('resolveRadioView', () => {
  it('defaults to unchecked and enabled', () => {
    const view = resolveRadioView({});

    expect(view.rootClassName).toBe(radioClassNames.root);
    expect(view.isChecked).toBe(false);
    expect(view.isDisabled).toBe(false);
  });

  it('applies the checked modifier', () => {
    const view = resolveRadioView({ checked: true });

    expect(view.rootClassName).toBe(`${radioClassNames.root} ${radioClassNames.checked}`);
    expect(view.isChecked).toBe(true);
  });

  it('applies the disabled modifier', () => {
    const view = resolveRadioView({ disabled: true });

    expect(view.rootClassName).toBe(`${radioClassNames.root} ${radioClassNames.disabled}`);
    expect(view.isDisabled).toBe(true);
  });

  it('appends the consumer className last', () => {
    const view = resolveRadioView({ checked: true, className: 'page-radio' });

    expect(view.rootClassName).toBe(
      `${radioClassNames.root} ${radioClassNames.checked} page-radio`,
    );
  });
});
