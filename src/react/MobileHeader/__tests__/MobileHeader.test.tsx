import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { mobileHeaderClassNames as cn } from '../../../core';
import { MobileHeader } from '../MobileHeader';

const renderAt = (ui: ReactElement) => {
  const router = createMemoryRouter([{ path: '*', element: ui }], {
    initialEntries: ['/'],
  });
  return render(<RouterProvider router={router} />);
};

describe('MobileHeader', () => {
  it('calls onOpenChange when the toggle is clicked', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();

    renderAt(
      <MobileHeader open={false} onOpenChange={onOpenChange} menuIcon={<span>menu</span>} />,
    );

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('omits the overlay when closed', () => {
    const { container } = renderAt(<MobileHeader open={false} onOpenChange={() => undefined} />);

    expect(container.querySelector(`.${cn.overlay}`)).toBeNull();
  });

  it('renders the overlay and active item when open', () => {
    renderAt(
      <MobileHeader
        open
        onOpenChange={() => undefined}
        closeIcon={<span>close</span>}
        items={[{ id: 'home', label: 'Home', active: true }]}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Navigation menu' })).toBeInTheDocument();
    expect(screen.getByText('Home').closest(`.${cn.item}`)).toHaveClass(cn.itemActive);
  });

  it('renders a react-router Link when item.to is set', () => {
    renderAt(
      <MobileHeader
        open
        onOpenChange={() => undefined}
        items={[{ id: 'home', label: 'Home', to: '/home', active: true }]}
      />,
    );

    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/home');
  });

  it('fires onLogout from the overlay footer', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();

    renderAt(
      <MobileHeader
        open
        onOpenChange={() => undefined}
        onLogout={onLogout}
        logoutIcon={<span>out</span>}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Log Out/i }));
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it('merges the consumer className onto the root', () => {
    const { container } = renderAt(
      <MobileHeader open={false} onOpenChange={() => undefined} className="app-header" />,
    );

    expect(container.querySelector(`.${cn.root}`)).toHaveClass(cn.root, 'app-header');
  });

  it('renders sticky sentinel before the header inside a single shell', () => {
    const { container } = renderAt(<MobileHeader open={false} onOpenChange={() => undefined} />);

    const shell = container.firstElementChild;
    expect(shell).toHaveClass(cn.shell);
    expect(shell?.firstElementChild).toHaveClass(cn.stickySentinel);
    expect(shell?.querySelector(`.${cn.root}`)).not.toBeNull();
  });

  it('adds stuck class when the sticky sentinel leaves the viewport', () => {
    let observerCallback: IntersectionObserverCallback | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();

    class MockIntersectionObserver {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }
      observe = observe;
      disconnect = disconnect;
      unobserve = vi.fn();
      takeRecords = () => [];
      root = null;
      rootMargin = '';
      thresholds: number[] = [];
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

    try {
      const { container } = renderAt(<MobileHeader open={false} onOpenChange={() => undefined} />);

      expect(observe).toHaveBeenCalledOnce();
      expect(container.querySelector(`.${cn.root}`)).not.toHaveClass(cn.stuck);

      act(() => {
        observerCallback?.(
          [{ isIntersecting: false } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        );
      });

      expect(container.querySelector(`.${cn.root}`)).toHaveClass(cn.stuck);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps the overlay until the exit animation ends', () => {
    const { container, rerender } = render(
      <MemoryRouter>
        <MobileHeader open onOpenChange={() => undefined} closeIcon={<span>close</span>} />
      </MemoryRouter>,
    );

    expect(container.querySelector(`.${cn.overlay}`)).toHaveClass(cn.overlayEnter);

    rerender(
      <MemoryRouter>
        <MobileHeader open={false} onOpenChange={() => undefined} closeIcon={<span>close</span>} />
      </MemoryRouter>,
    );

    const exitingOverlay = container.querySelector(`.${cn.overlay}`);
    expect(exitingOverlay).not.toBeNull();
    expect(exitingOverlay).toHaveClass(cn.overlayExit);

    // jsdom: синтезируем animationName (AnimationEvent может отсутствовать).
    const event = new Event('animationend', { bubbles: true });
    Object.defineProperty(event, 'animationName', { value: 'ambt-mh-fade-out' });
    act(() => {
      exitingOverlay?.dispatchEvent(event);
    });

    expect(container.querySelector(`.${cn.overlay}`)).toBeNull();
  });
});
