import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { chipClassNames } from '../../../core/Chip';
import { Chip } from '../Chip';

describe('Chip', () => {
  it('renders the label', () => {
    render(<Chip>Option</Chip>);

    expect(screen.getByText('Option')).toBeInTheDocument();
  });

  it('shows dismiss when onDismiss is provided', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(<Chip onDismiss={onDismiss}>Option</Chip>);

    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('hides dismiss when dismissible is false', () => {
    render(
      <Chip dismissible={false} onDismiss={() => undefined}>
        Option
      </Chip>,
    );

    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
  });

  it('applies the disabled class', () => {
    const { container } = render(
      <Chip disabled onDismiss={() => undefined}>
        Option
      </Chip>,
    );

    expect(container.firstChild).toHaveClass(chipClassNames.disabled);
    expect(screen.getByRole('button', { name: 'Remove' })).toBeDisabled();
  });
});
