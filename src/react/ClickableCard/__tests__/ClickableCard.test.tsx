import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { clickableCardClassNames } from '../../../core';
import { ClickableCard } from '../ClickableCard';

describe('ClickableCard', () => {
  it('renders the icon and the label', () => {
    const { container } = render(
      <ClickableCard icon={<svg role="img" aria-label="plus" />}>Create board</ClickableCard>,
    );

    expect(screen.getByRole('button', { name: /Create board/ })).toBeInTheDocument();
    expect(container.querySelector(`.${clickableCardClassNames.icon}`)).not.toBeNull();
    expect(screen.getByText('Create board').className).toBe(clickableCardClassNames.label);
  });

  it('omits the icon slot when no icon is passed', () => {
    const { container } = render(<ClickableCard>Create board</ClickableCard>);

    expect(container.querySelector(`.${clickableCardClassNames.icon}`)).toBeNull();
  });

  // Кнопка без типа внутри формы отправляет её — умолчание обязано быть button.
  it('is a plain button by default and keeps an explicit type', () => {
    const { rerender } = render(<ClickableCard>Create</ClickableCard>);

    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');

    rerender(<ClickableCard type="submit">Create</ClickableCard>);

    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
  });

  it('calls onClick and stays silent when disabled', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<ClickableCard onClick={onClick}>Create</ClickableCard>);

    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <ClickableCard onClick={onClick} disabled>
        Create
      </ClickableCard>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps the consumer className alongside the root one', () => {
    render(<ClickableCard className="tile">Create</ClickableCard>);

    expect(screen.getByRole('button').className).toBe(`${clickableCardClassNames.root} tile`);
  });
});
