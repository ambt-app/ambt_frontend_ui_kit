import { describe, expect, it } from 'vitest';
import { switchClassNames } from '../classNames';
import { resolveSwitchView } from '../logic';

describe('resolveSwitchView', () => {
  it('defaults to unchecked and enabled', () => {
    const view = resolveSwitchView({});

    expect(view.rootClassName).toBe(switchClassNames.root);
    expect(view.isChecked).toBe(false);
    expect(view.isDisabled).toBe(false);
  });

  it('applies the checked modifier', () => {
    const view = resolveSwitchView({ checked: true });

    expect(view.rootClassName).toBe(`${switchClassNames.root} ${switchClassNames.checked}`);
    expect(view.isChecked).toBe(true);
  });

  it('applies the disabled modifier', () => {
    const view = resolveSwitchView({ disabled: true });

    expect(view.rootClassName).toBe(`${switchClassNames.root} ${switchClassNames.disabled}`);
    expect(view.isDisabled).toBe(true);
  });

  it('appends the consumer className last', () => {
    const view = resolveSwitchView({ checked: true, className: 'page-switch' });

    expect(view.rootClassName).toBe(
      `${switchClassNames.root} ${switchClassNames.checked} page-switch`,
    );
  });
});
