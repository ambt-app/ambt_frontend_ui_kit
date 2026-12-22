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

  // AMBT-650: кадр CH-3.8.3 — ушедший человек остаётся читаемым, ✕ при этом может быть жив.
  it('marks a gone chip without disabling it', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const { container } = render(
      <Chip gone onDismiss={onDismiss}>
        Option
      </Chip>,
    );

    expect(container.firstChild).toHaveClass(chipClassNames.gone);
    expect(container.firstChild).not.toHaveClass(chipClassNames.disabled);
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('disables only the dismiss button with dismissDisabled', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const { container } = render(
      <Chip dismissDisabled onDismiss={onDismiss}>
        Option
      </Chip>,
    );

    expect(container.firstChild).not.toHaveClass(chipClassNames.disabled);
    const button = screen.getByRole('button', { name: 'Remove' });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  // AMBT-657: кадр DmModal «Кому» — размер md и слот аватара-заглушки.
  it('renders size md with the avatar slot before the label', () => {
    const { container } = render(
      <Chip size="md" avatar={<span data-testid="av">ДС</span>} onDismiss={() => undefined}>
        Д. Соколова
      </Chip>,
    );

    expect(container.firstChild).toHaveClass(chipClassNames.md);
    const avatar = screen.getByTestId('av').parentElement;
    expect(avatar).toHaveClass(chipClassNames.avatar);
    // Инициалы «ДС» — декор: имя читается подписью, диктор не должен читать их перед ней.
    expect(avatar).toHaveAttribute('aria-hidden', 'true');
    expect(avatar?.nextElementSibling).toHaveClass(chipClassNames.label);
  });

  it('has no avatar wrapper and no md class by default', () => {
    const { container } = render(<Chip>Option</Chip>);

    expect(container.firstChild).not.toHaveClass(chipClassNames.md);
    expect(container.querySelector(`.${chipClassNames.avatar}`)).toBeNull();
  });
});
