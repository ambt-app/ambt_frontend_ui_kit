import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { radioClassNames } from '../../../core/Radio';
import { Radio } from '../Radio';

describe('Radio', () => {
  it('renders the label from children', () => {
    render(<Radio>Accept</Radio>);

    expect(screen.getByRole('radio', { name: 'Accept' })).toBeInTheDocument();
  });

  it('selects on click', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(<Radio onCheckedChange={onCheckedChange}>Accept</Radio>);

    const input = screen.getByRole('radio', { name: 'Accept' });
    expect(input).not.toBeChecked();

    await user.click(input);

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(input).toBeChecked();
    expect(input.closest('label')).toHaveClass(radioClassNames.checked);
  });

  it('supports controlled checked', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <Radio checked={false} onCheckedChange={onCheckedChange}>
        Accept
      </Radio>,
    );

    await user.click(screen.getByRole('radio', { name: 'Accept' }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('radio', { name: 'Accept' })).not.toBeChecked();
  });

  it('does not select when disabled', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <Radio disabled onCheckedChange={onCheckedChange}>
        Accept
      </Radio>,
    );

    await user.click(screen.getByRole('radio', { name: 'Accept' }));
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Accept' }).closest('label')).toHaveClass(
      radioClassNames.disabled,
    );
  });
});
