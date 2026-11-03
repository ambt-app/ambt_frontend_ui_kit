import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { entityDrawerStateClassNames as cls } from '../../../core';
import { Button } from '../../Button';
import { EntityDrawerState } from '../EntityDrawerState';

describe('EntityDrawerState (react)', () => {
  it('announces the state by its title with the English default and an icon', () => {
    const { container } = render(<EntityDrawerState state="noAccess" />);

    expect(screen.getByRole('status', { name: 'No access' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'No access' })).toBeInTheDocument();
    expect(container.querySelector(`.${cls.icon} svg`)).not.toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('takes the labels of the consumer and closes the drawer from the head', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <EntityDrawerState
        state="deleted"
        title="Удалено"
        description="Страницу удалили из корзины, или ссылка неверна"
        closeLabel="Закрыть"
        onClose={onClose}
      />,
    );

    expect(screen.getByRole('status', { name: 'Удалено' })).toHaveTextContent(
      'Страницу удалили из корзины',
    );
    await user.click(screen.getByRole('button', { name: /Закрыть/ }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('alerts and retries after an error', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<EntityDrawerState state="error" onRetry={onRetry} retryLabel="Повторить" />);

    expect(screen.getByRole('alert', { name: "Couldn't load" })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('takes one action of the consumer instead of retry', () => {
    render(
      <EntityDrawerState
        state="trashed"
        title="Страница в корзине"
        action={<Button variant="secondary">Открыть в вики</Button>}
      />,
    );

    expect(screen.getByRole('button', { name: 'Открыть в вики' })).toBeInTheDocument();
  });

  it('shows a busy skeleton with an avatar for a person', () => {
    const { container } = render(
      <EntityDrawerState state="loading" shape="person" title="Загрузка" />,
    );

    const status = screen.getByRole('status', { name: 'Загрузка' });
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector(`.${cls.barAvatar}`)).not.toBeNull();
    expect(container.querySelectorAll(`.${cls.barLine}`)).toHaveLength(3);
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('keeps its role and name over the attributes of the consumer', () => {
    render(<EntityDrawerState state="deleted" role="region" aria-labelledby="other" id="x" />);

    expect(screen.getByRole('status', { name: 'Deleted' })).toHaveAttribute('id', 'x');
  });
});
