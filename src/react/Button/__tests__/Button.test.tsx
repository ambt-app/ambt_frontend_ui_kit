import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { buttonClassNames } from '../../../core';
import { Button } from '../Button';

const renderAt = (ui: ReactElement, path = '/') => {
  const router = createMemoryRouter([{ path: '*', element: ui }], {
    initialEntries: [path],
  });
  return render(<RouterProvider router={router} />);
};

describe('Button', () => {
  it('renders a native button with the label', () => {
    renderAt(<Button>Save</Button>);

    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('applies the size class', () => {
    renderAt(
      <Button size="large" aria-label="Large">
        Large
      </Button>,
    );

    expect(screen.getByRole('button', { name: 'Large' })).toHaveClass(buttonClassNames.large);
  });

  it('applies the composer size class, icon-only included', () => {
    renderAt(
      <>
        <Button size="composer">Send</Button>
        <Button size="composer" icon={<span>+</span>} iconOnly aria-label="Attach" />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Send' })).toHaveClass(buttonClassNames.composer);
    expect(screen.getByRole('button', { name: 'Attach' })).toHaveClass(
      buttonClassNames.composer,
      buttonClassNames.iconOnly,
    );
  });

  it('renders as a link when `to` is set', () => {
    renderAt(<Button to="/lobby">Lobby</Button>);

    expect(screen.getByRole('link', { name: 'Lobby' })).toHaveAttribute('href', '/lobby');
  });

  it('marks the link as the current page when active', () => {
    renderAt(<Button to="/lobby" active aria-label="Home" iconOnly icon={<span>⌂</span>} />);

    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  });

  it('exposes aria-pressed=false when active is explicitly false', () => {
    renderAt(<Button active={false}>Toggle</Button>);

    expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('exposes aria-pressed=true when active', () => {
    renderAt(<Button active>Toggle</Button>);

    expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('omits aria-pressed when active is not passed', () => {
    renderAt(<Button>Plain</Button>);

    expect(screen.getByRole('button', { name: 'Plain' })).not.toHaveAttribute('aria-pressed');
  });

  // Нажатость без `active` — без его подложки, например подпись внутри
  // применённой плашки `ButtonGroup`.
  it('keeps the consumer aria-pressed when active is not passed', () => {
    renderAt(<Button aria-pressed>Toggle</Button>);

    expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('lets active win over the consumer aria-pressed', () => {
    renderAt(
      <Button active={false} aria-pressed>
        Toggle
      </Button>,
    );

    expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('disables the control and shows a spinner while loading', () => {
    renderAt(
      <Button loading aria-label="Save">
        Save
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button.querySelector('[class*="spinner"]')).not.toBeNull();
  });

  it('infers icon-only when only an icon is provided', () => {
    renderAt(<Button icon={<span data-testid="icon">i</span>} aria-label="Icon" />);

    expect(screen.getByRole('button', { name: 'Icon' })).toBeInTheDocument();
    expect(screen.getByTestId('icon')).toBeInTheDocument();
  });

  it('fires onClick when enabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderAt(<Button onClick={onClick}>Go</Button>);

    await user.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('fires onClick on a link', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderAt(
      <Button to="/lobby" onClick={onClick}>
        Lobby
      </Button>,
    );

    await user.click(screen.getByRole('link', { name: 'Lobby' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('swallows clicks on a disabled link', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderAt(
      <Button to="/lobby" disabled onClick={onClick}>
        Lobby
      </Button>,
    );

    await user.click(screen.getByRole('link', { name: 'Lobby' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('renders the link variant in the accent tone by default', () => {
    renderAt(<Button variant="link">Восстановить</Button>);

    expect(screen.getByRole('button', { name: 'Восстановить' })).toHaveClass(
      buttonClassNames.link,
      buttonClassNames.toneAccent,
    );
  });

  // Тон обязан дойти до ядра и не протечь в DOM атрибутом.
  it('passes the tone of a link through', () => {
    renderAt(
      <Button variant="link" tone="danger">
        Отозвать
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Отозвать' });
    expect(button).toHaveClass(buttonClassNames.toneDanger);
    expect(button).not.toHaveAttribute('tone');
  });

  // Признак обязан дойти до ядра и не протечь в DOM атрибутом.
  it('draws a dashed frame on a secondary button', () => {
    renderAt(
      <Button variant="secondary" dashed>
        + Колонка
      </Button>,
    );

    const button = screen.getByRole('button', { name: '+ Колонка' });
    expect(button).toHaveClass(buttonClassNames.secondary, buttonClassNames.dashed);
    expect(button).not.toHaveAttribute('dashed');
  });

  it('throws when iconOnly is combined with children', () => {
    // Без роутера: RouterProvider перехватил бы ошибку своим errorElement.
    // React дублирует её в console.error — глушим, чтобы не мусорить в выводе.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() =>
      render(
        <Button iconOnly icon={<span>i</span>}>
          Save
        </Button>,
      ),
    ).toThrow('Button: iconOnly cannot be used together with children');

    consoleError.mockRestore();
  });
});
