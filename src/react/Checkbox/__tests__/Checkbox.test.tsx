import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { checkboxClassNames } from '../../../core';
import { Checkbox } from '../Checkbox';

describe('Checkbox', () => {
  it('renders the label', () => {
    render(<Checkbox label="Accept" />);

    expect(screen.getByRole('checkbox', { name: 'Accept' })).toBeInTheDocument();
  });

  it('toggles unchecked to checked', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(<Checkbox label="Accept" onCheckedChange={onCheckedChange} />);

    const control = screen.getByRole('checkbox', { name: 'Accept' });
    expect(control).toHaveAttribute('aria-checked', 'false');

    await user.click(control);

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(control).toHaveAttribute('aria-checked', 'true');
    expect(control).toHaveClass(checkboxClassNames.checked);
  });

  it('supports controlled checked', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(<Checkbox label="Accept" checked={false} onCheckedChange={onCheckedChange} />);

    await user.click(screen.getByRole('checkbox', { name: 'Accept' }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('checkbox', { name: 'Accept' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(<Checkbox label="Accept" disabled onCheckedChange={onCheckedChange} />);

    await user.click(screen.getByRole('checkbox', { name: 'Accept' }));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});
