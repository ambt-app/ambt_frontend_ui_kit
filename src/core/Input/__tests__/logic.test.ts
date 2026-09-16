import { describe, expect, it } from 'vitest';
import { inputClassNames } from '../classNames';
import { resolveInputView } from '../logic';

describe('resolveInputView', () => {
  it('defaults to a text input without modifiers', () => {
    const view = resolveInputView({});

    expect(view.rootClassName).toBe(inputClassNames.root);
    expect(view.showToggle).toBe(false);
    expect(view.inputType).toBe('text');
    expect(view.isDisabled).toBe(false);
  });

  it('applies the underline variant modifier', () => {
    const view = resolveInputView({ variant: 'underline' });

    expect(view.rootClassName).toContain(inputClassNames.underline);
  });

  it('does not add a modifier for the default variant', () => {
    const view = resolveInputView({ variant: 'default' });

    expect(view.rootClassName).toBe(inputClassNames.root);
    expect(view.rootClassName).not.toContain(inputClassNames.underline);
  });

  it('appends the consumer className last', () => {
    const view = resolveInputView({ className: 'form-field' });

    expect(view.rootClassName).toBe(`${inputClassNames.root} form-field`);
  });

  it('marks the code field', () => {
    const view = resolveInputView({ code: true });

    expect(view.rootClassName).toBe(`${inputClassNames.root} ${inputClassNames.code}`);
    expect(view.isCode).toBe(true);
    expect(resolveInputView({}).isCode).toBe(false);
  });

  it('applies error and disabled modifiers', () => {
    const view = resolveInputView({ hasError: true, disabled: true });

    expect(view.rootClassName).toContain(inputClassNames.error);
    expect(view.rootClassName).toContain(inputClassNames.disabled);
    expect(view.isDisabled).toBe(true);
  });

  it('marks password fields and shows the toggle', () => {
    const view = resolveInputView({ type: 'password' });

    expect(view.rootClassName).toContain(inputClassNames.password);
    expect(view.showToggle).toBe(true);
    expect(view.inputType).toBe('password');
  });

  it('switches inputType to text when the password is visible', () => {
    const view = resolveInputView({ type: 'password', passwordVisible: true });

    expect(view.inputType).toBe('text');
    expect(view.showToggle).toBe(true);
    expect(view.toggleClassName).toContain(inputClassNames.toggleVisible);
  });

  it('does not mark the toggle visible when the password is hidden', () => {
    const view = resolveInputView({ type: 'password', passwordVisible: false });

    expect(view.toggleClassName).toBe(inputClassNames.toggle);
  });

  it('shows the hint only when the adapter reports one', () => {
    expect(resolveInputView({}).showHint).toBe(false);
    expect(resolveInputView({ hasHint: true }).showHint).toBe(true);
    expect(resolveInputView({}).hintClassName).toBe(inputClassNames.hint);
  });

  it('exposes element class names for the adapter', () => {
    const view = resolveInputView({});

    expect(view.labelClassName).toBe(inputClassNames.label);
    expect(view.fieldClassName).toBe(inputClassNames.field);
    expect(view.controlClassName).toBe(inputClassNames.control);
    expect(view.toggleClassName).toBe(inputClassNames.toggle);
    expect(view.errorClassName).toBe(inputClassNames.errorMessage);
  });
});
