import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EntityDrawerState } from '../EntityDrawerState';

describe('EntityDrawerState (react)', () => {
  it('announces the state by its title with the English default', () => {
    render(<EntityDrawerState state="noAccess" />);

    expect(screen.getByRole('status', { name: 'No access' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'No access' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('takes the labels of the consumer and closes the drawer', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <EntityDrawerState
        state="deleted"
        title="Удалено"
        description="Страницы больше нет."
        closeLabel="Закрыть"
        onClose={onClose}
      />,
    );

    expect(screen.getByRole('status', { name: 'Удалено' })).toHaveTextContent(
      'Страницы больше нет.',
    );
    await user.click(screen.getByRole('button', { name: /Закрыть/ }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps its status role and name over the attributes of the consumer', () => {
    render(<EntityDrawerState state="deleted" role="region" aria-labelledby="other" id="x" />);

    expect(screen.getByRole('status', { name: 'Deleted' })).toHaveAttribute('id', 'x');
  });

  it('retries after an error', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<EntityDrawerState state="error" onRetry={onRetry} retryLabel="Повторить" />);

    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('is busy while loading and keeps a single status', () => {
    render(<EntityDrawerState state="loading" title="Загрузка" />);

    const status = screen.getByRole('status', { name: 'Загрузка' });
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });
});
