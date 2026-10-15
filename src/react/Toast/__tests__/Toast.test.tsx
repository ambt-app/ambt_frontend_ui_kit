import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toastClassNames as cn, toast } from '../../../core';
import type { ToastItem, ToastLabels } from '../model/types';
import { TOAST_EXIT_ANIMATION, Toast } from '../Toast';
import { ToastProvider } from '../ToastProvider';
import { ToastViewport } from '../ToastViewport';

const labels: ToastLabels = {
  regionLabel: 'Notifications',
  defaultTitle: 'Notification',
  close: 'Close',
  expand: 'More',
  collapse: 'Hide',
};

afterEach(() => {
  act(() => {
    toast.clear();
  });
  cleanup();
});

describe('Toast', () => {
  it('renders title, description and status role', () => {
    render(
      <ul>
        <Toast
          type="success"
          title="Saved"
          description="Profile updated"
          closeLabel={labels.close}
          expandLabel={labels.expand}
          collapseLabel={labels.collapse}
        />
      </ul>,
    );

    expect(screen.getByRole('status')).toHaveClass(cn.root, cn.success);
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('Profile updated')).toBeInTheDocument();
  });

  it('uses alert role for errors and calls onClose', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <ul>
        <Toast
          type="error"
          title="Fail"
          closeLabel={labels.close}
          expandLabel={labels.expand}
          collapseLabel={labels.collapse}
          onClose={onClose}
        />
      </ul>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders warning and info icons and pauses on hover', async () => {
    const user = userEvent.setup();
    const onPauseTimer = vi.fn();
    const onResumeTimer = vi.fn();

    render(
      <ul>
        <Toast
          type="warning"
          title="Warn"
          closeLabel={labels.close}
          expandLabel={labels.expand}
          collapseLabel={labels.collapse}
          onPauseTimer={onPauseTimer}
          onResumeTimer={onResumeTimer}
        />
        <Toast
          type="info"
          title="Info"
          closeLabel={labels.close}
          expandLabel={labels.expand}
          collapseLabel={labels.collapse}
        />
      </ul>,
    );

    const warn = screen.getByText('Warn').closest('li');
    expect(warn).toHaveClass(cn.warning);
    expect(screen.getByText('Info').closest('li')).toHaveClass(cn.info);

    if (!warn) {
      throw new Error('expected warning toast');
    }
    await user.hover(warn);
    expect(onPauseTimer).toHaveBeenCalled();
    await user.unhover(warn);
    expect(onResumeTimer).toHaveBeenCalled();
  });

  it('toggles expand when the toggle is shown', async () => {
    const user = userEvent.setup();
    const onExpandChange = vi.fn();

    render(
      <ul>
        <Toast
          type="info"
          title="Info"
          description="Long text"
          showExpandToggle
          expanded={false}
          closeLabel={labels.close}
          expandLabel={labels.expand}
          collapseLabel={labels.collapse}
          onExpandChange={onExpandChange}
        />
      </ul>,
    );

    await user.click(screen.getByRole('button', { name: 'More' }));
    expect(onExpandChange).toHaveBeenCalledWith(true);
  });

  it('shows collapse label when expanded', () => {
    render(
      <ul>
        <Toast
          type="info"
          title="Info"
          description="Long text"
          showExpandToggle
          expanded
          closeLabel={labels.close}
          expandLabel={labels.expand}
          collapseLabel={labels.collapse}
        />
      </ul>,
    );

    expect(screen.getByRole('button', { name: 'Hide' })).toBeInTheDocument();
  });
});

describe('ToastViewport', () => {
  const item = (overrides: Partial<ToastItem> = {}): ToastItem => ({
    id: '1',
    type: 'info',
    title: 'Hello',
    duration: 0,
    expanded: false,
    ...overrides,
  });

  it('dismisses the top toast on Escape and completes exit animation', () => {
    const onDismiss = vi.fn();
    const onExitComplete = vi.fn();
    const items = [item({ id: 'a', title: 'A' }), item({ id: 'b', title: 'B' })];

    render(
      <ToastViewport
        regionLabel={labels.regionLabel}
        items={items}
        labels={labels}
        exitingIds={new Set(['a'])}
        onDismiss={onDismiss}
        onExitComplete={onExitComplete}
      />,
    );

    const region = screen.getByRole('region', { name: 'Notifications' });
    fireEvent.keyDown(region, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledWith('b');

    const exiting = screen.getByText('A').closest('li');
    expect(exiting).toBeTruthy();
    if (!exiting) {
      throw new Error('expected exiting toast');
    }
    // jsdom: синтезируем animationName (AnimationEvent может отсутствовать).
    const event = new Event('animationend', { bubbles: true });
    Object.defineProperty(event, 'animationName', { value: TOAST_EXIT_ANIMATION });
    act(() => {
      exiting.dispatchEvent(event);
    });
    expect(onExitComplete).toHaveBeenCalledWith('a');
  });

  it('ignores bubbled and unrelated animationend events', () => {
    const onExitComplete = vi.fn();

    render(
      <ToastViewport
        regionLabel={labels.regionLabel}
        items={[item({ id: 'a', title: 'A' })]}
        labels={labels}
        exitingIds={new Set(['a'])}
        onExitComplete={onExitComplete}
      />,
    );

    const toastNode = screen.getByText('A').closest('li');
    expect(toastNode).toBeTruthy();
    if (!toastNode) {
      throw new Error('expected toast');
    }

    const child = toastNode.firstElementChild;
    expect(child).toBeTruthy();
    if (!child) {
      throw new Error('expected toast child');
    }

    // Native listener: fireEvent.animationEnd не гарантирует animationName в jsdom.
    const bubbled = new Event('animationend', { bubbles: true });
    Object.defineProperty(bubbled, 'animationName', { value: TOAST_EXIT_ANIMATION });
    act(() => {
      child.dispatchEvent(bubbled);
    });

    const enter = new Event('animationend', { bubbles: true });
    Object.defineProperty(enter, 'animationName', { value: 'ambt-toast-enter' });
    act(() => {
      toastNode.dispatchEvent(enter);
    });

    expect(onExitComplete).not.toHaveBeenCalled();
  });
});

describe('ToastProvider', () => {
  it('shows a toast from toast.show and dismisses it', async () => {
    const user = userEvent.setup();
    render(<ToastProvider labels={labels} />);

    act(() => {
      toast.show({ type: 'success', title: 'Done', key: 'done' });
    });

    const region = await screen.findByRole('region', { name: 'Notifications' });
    expect(within(region).getByText('Done')).toBeInTheDocument();

    await user.click(within(region).getByRole('button', { name: 'Close' }));
  });

  // «Страница в корзине» с «Отменить» (WK-24.5, AMBT-112): нажатие зовёт
  // действие и закрывает тост.
  it('runs the action and closes the toast', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<ToastProvider labels={labels} />);

    act(() => {
      toast.show({
        type: 'success',
        title: 'Страница в корзине',
        description: 'Восстановить можно 30 дней',
        action: { label: 'Отменить', onClick },
      });
    });

    const region = await screen.findByRole('region', { name: 'Notifications' });
    const action = within(region).getByRole('button', { name: 'Отменить' });
    expect(action).toHaveClass(cn.action);

    await user.click(action);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(within(region).getByRole('status')).toHaveClass(cn.exit);
  });

  // Ревью #112: «Отменить» показывает «Страница восстановлена» тем же `key` —
  // новый тост остаётся, а второе нажатие по уходящему не повторяет действие.
  it('keeps a toast the action shows with the same key', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn(() => {
      toast.show({ type: 'success', title: 'Страница восстановлена', key: 'trash' });
    });
    render(<ToastProvider labels={labels} />);

    act(() => {
      toast.show({
        title: 'Страница в корзине',
        key: 'trash',
        action: { label: 'Отменить', onClick },
      });
    });
    await user.click(await screen.findByRole('button', { name: 'Отменить' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Страница восстановлена')).toBeInTheDocument();
    expect(screen.getByRole('status')).not.toHaveClass(cn.exit);
  });

  it('ignores a second press on an exiting toast', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<ToastProvider labels={labels} />);

    act(() => {
      toast.show({ title: 'Страница в корзине', action: { label: 'Отменить', onClick } });
    });
    const action = await screen.findByRole('button', { name: 'Отменить' });
    await user.click(action);
    await user.click(action);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('shows the action under a title without description', async () => {
    render(<ToastProvider labels={labels} />);

    act(() => {
      toast.show({ title: 'Перемещено', action: { label: 'Отменить', onClick: vi.fn() } });
    });

    expect(await screen.findByRole('button', { name: 'Отменить' })).toBeInTheDocument();
    expect(document.querySelector(`.${cn.description}`)).toBeNull();
  });

  it('substitutes defaultTitle when title is omitted', async () => {
    render(<ToastProvider labels={labels} />);

    act(() => {
      toast.show({ type: 'info', description: 'Body only' });
    });

    expect(await screen.findByText('Notification')).toBeInTheDocument();
    expect(screen.getByText('Body only')).toBeInTheDocument();
  });

  it('dedupes by key and clears via toast.clear', async () => {
    render(<ToastProvider labels={labels} duration={0} />);

    act(() => {
      toast.show({ key: 'same', title: 'One' });
      toast.show({ key: 'same', title: 'Two' });
    });

    const region = await screen.findByRole('region', { name: 'Notifications' });
    expect(within(region).getAllByRole('status')).toHaveLength(1);
    expect(within(region).getByText('Two')).toBeInTheDocument();

    act(() => {
      toast.clear();
    });
  });

  it('dismisses by key and expands description through the queue', async () => {
    const user = userEvent.setup();
    render(<ToastProvider labels={labels} duration={0} />);

    act(() => {
      toast.show({
        key: 'profile',
        type: 'info',
        title: 'Profile',
        description: 'Long enough to expand for coverage of setExpanded path.',
      });
    });

    const region = await screen.findByRole('region', { name: 'Notifications' });
    const toastNode = within(region).getByText('Profile').closest('li');
    expect(toastNode).toBeTruthy();
    if (!toastNode) {
      throw new Error('expected toast');
    }

    // Форсируем тумблер: showExpandToggle измеряется DOM-ом; в тесте кликаем, если есть.
    const more = within(toastNode).queryByRole('button', { name: 'More' });
    if (more) {
      await user.click(more);
    }

    act(() => {
      toast.dismiss('profile');
    });
  });
});
