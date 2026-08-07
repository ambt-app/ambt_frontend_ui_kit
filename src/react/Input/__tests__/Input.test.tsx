import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { inputClassNames } from '../../../core';
import { Input } from '../Input';

describe('Input', () => {
  it('renders label and placeholder', () => {
    render(<Input label="Email" placeholder="you@example.com" />);

    expect(screen.getByLabelText('Email')).toHaveAttribute('placeholder', 'you@example.com');
  });

  it('shows the error message and marks the control invalid', () => {
    render(<Input label="Name" error="Required" />);

    const control = screen.getByLabelText('Name');
    expect(control).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
    expect(control.closest(`.${inputClassNames.root}`)).toHaveClass(inputClassNames.error);
  });

  it('disables the control', () => {
    render(<Input label="Name" disabled />);

    expect(screen.getByLabelText('Name')).toBeDisabled();
    expect(screen.getByLabelText('Name').closest(`.${inputClassNames.root}`)).toHaveClass(
      inputClassNames.disabled,
    );
  });

  it('applies the underline variant class', () => {
    render(<Input label="Name" variant="underline" />);

    expect(screen.getByLabelText('Name').closest(`.${inputClassNames.root}`)).toHaveClass(
      inputClassNames.underline,
    );
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    render(<Input label="Password" type="password" defaultValue="secret" />);

    const control = screen.getByLabelText('Password');
    expect(control).toHaveAttribute('type', 'password');

    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(toggle.querySelector('svg')).not.toBeNull();
    await user.click(toggle);

    expect(control).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('supports controlled password visibility', async () => {
    const user = userEvent.setup();
    const onPasswordVisibilityChange = vi.fn();

    render(
      <Input
        label="Password"
        type="password"
        passwordVisible={false}
        onPasswordVisibilityChange={onPasswordVisibilityChange}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(onPasswordVisibilityChange).toHaveBeenCalledWith(true);
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
  });

  it('supports controlled value via onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<Input label="Name" value="Hi" onChange={onChange} />);

    await user.type(screen.getByLabelText('Name'), '!');
    expect(onChange).toHaveBeenCalled();
  });
});
