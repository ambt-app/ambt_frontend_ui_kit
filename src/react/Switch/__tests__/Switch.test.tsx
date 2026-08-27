import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { switchClassNames } from '../../../core/Switch';
import { Switch } from '../Switch';

describe('Switch', () => {
  it('renders as a switch with the label from children', () => {
    render(<Switch>Wi-Fi</Switch>);

    expect(screen.getByRole('switch', { name: 'Wi-Fi' })).toBeInTheDocument();
  });

  it('toggles on and off', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(<Switch onCheckedChange={onCheckedChange}>Wi-Fi</Switch>);

    const input = screen.getByRole('switch', { name: 'Wi-Fi' });
    expect(input).not.toBeChecked();

    await user.click(input);
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    expect(input).toBeChecked();
    expect(input.closest('label')).toHaveClass(switchClassNames.checked);

    await user.click(input);
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
    expect(input).not.toBeChecked();
  });

  it('supports controlled checked', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <Switch checked={false} onCheckedChange={onCheckedChange}>
        Wi-Fi
      </Switch>,
    );

    await user.click(screen.getByRole('switch', { name: 'Wi-Fi' }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('switch', { name: 'Wi-Fi' })).not.toBeChecked();
  });

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <Switch disabled onCheckedChange={onCheckedChange}>
        Wi-Fi
      </Switch>,
    );

    await user.click(screen.getByRole('switch', { name: 'Wi-Fi' }));
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(screen.getByRole('switch', { name: 'Wi-Fi' }).closest('label')).toHaveClass(
      switchClassNames.disabled,
    );
  });
});
