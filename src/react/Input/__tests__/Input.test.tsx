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

  it('describes the control by its hint', () => {
    render(<Input label="Ключ задач" hint="Ключ станет префиксом задач: PLAT-1, PLAT-2…" />);

    const control = screen.getByLabelText('Ключ задач');
    const hint = screen.getByText('Ключ станет префиксом задач: PLAT-1, PLAT-2…');
    expect(hint).toHaveClass(inputClassNames.hint);
    expect(control).toHaveAttribute('aria-describedby', hint.id);
    expect(control).toHaveAccessibleDescription('Ключ станет префиксом задач: PLAT-1, PLAT-2…');
  });

  // При ошибке подсказка остаётся и стоит под ней (прототип :1756–1757);
  // скринридер читает описание потребителя, ошибку и подсказку в том же порядке.
  it('keeps the hint under the error and reads both after the consumer description', () => {
    render(
      <>
        <span id="board-note">Только для администраторов</span>
        <Input
          label="Название"
          aria-describedby="board-note"
          error="Доска с таким названием уже есть."
          hint="Префикс ключа не меняется"
        />
      </>,
    );

    const control = screen.getByLabelText('Название');
    const error = screen.getByRole('alert');
    const hint = screen.getByText('Префикс ключа не меняется');
    expect(control).toHaveAttribute('aria-describedby', `board-note ${error.id} ${hint.id}`);
    expect(error.nextElementSibling).toBe(hint);
  });

  // `hint={cond && '…'}` даёт `false`: ни пустого узла, ни описания.
  it('renders nothing for an empty hint', () => {
    const { container, rerender } = render(<Input label="Название" hint="" />);

    expect(container.querySelector(`.${inputClassNames.hint}`)).toBeNull();
    expect(screen.getByLabelText('Название')).not.toHaveAttribute('aria-describedby');

    rerender(<Input label="Название" hint={false} />);

    expect(container.querySelector(`.${inputClassNames.hint}`)).toBeNull();
    expect(screen.getByLabelText('Название')).not.toHaveAttribute('aria-describedby');
  });

  // Признак доходит до ядра и не протекает в DOM атрибутом; контролу — умолчания
  // набора кода, которые потребитель перебивает своими.
  it('renders the code field', () => {
    const { rerender } = render(<Input label="Ключ задач" code />);

    const control = screen.getByLabelText('Ключ задач');
    expect(control.closest(`.${inputClassNames.root}`)).toHaveClass(inputClassNames.code);
    expect(control).toHaveAttribute('spellcheck', 'false');
    expect(control).toHaveAttribute('autocapitalize', 'characters');
    expect(control).not.toHaveAttribute('code');

    rerender(<Input label="Ключ задач" code spellCheck autoCapitalize="off" />);

    expect(control).toHaveAttribute('spellcheck', 'true');
    expect(control).toHaveAttribute('autocapitalize', 'off');
  });

  it('leaves a plain field without the code defaults', () => {
    render(<Input label="Название" />);

    const control = screen.getByLabelText('Название');
    expect(control).not.toHaveAttribute('spellcheck');
    expect(control).not.toHaveAttribute('autocapitalize');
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
