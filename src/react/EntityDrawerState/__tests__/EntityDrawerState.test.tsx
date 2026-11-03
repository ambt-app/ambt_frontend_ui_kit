import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { buttonClassNames, entityDrawerStateClassNames as cls } from '../../../core';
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

  // Атрибуты потребителя — на корне; статус и его имя — на панели, их не заменить.
  it('keeps the status and its name whatever the attributes of the consumer', () => {
    const { container } = render(
      <EntityDrawerState state="deleted" role="region" aria-labelledby="other" id="x" />,
    );

    const status = screen.getByRole('status', { name: 'Deleted' });
    expect(status).toHaveClass(cls.panel);
    expect(container.firstElementChild).toHaveAttribute('id', 'x');
    expect(container.firstElementChild).toHaveAttribute('role', 'region');
    expect(container.firstElementChild).not.toBe(status);
    // Регион один, и атрибутов потребителя на нём нет: `id` не двоится.
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(status).not.toHaveAttribute('id');
  });

  // Регион — один узел: смена состояния в открытой шторке — смена его
  // содержимого, а не новый узел, и скринридер её слышит.
  it('keeps one live region from the skeleton to the panel', () => {
    const { rerender } = render(<EntityDrawerState state="loading" title="Загрузка" />);
    const region = screen.getByRole('status', { name: 'Загрузка' });
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(region).toHaveClass(cls.skeleton);
    expect(region).not.toHaveClass(cls.panel);

    rerender(<EntityDrawerState state="noAccess" title="Нет доступа" />);
    expect(screen.getByRole('status', { name: 'Нет доступа' })).toBe(region);
    expect(region).not.toHaveAttribute('aria-busy');
    expect(region).toHaveClass(cls.panel);
    expect(region).not.toHaveClass(cls.skeleton);

    rerender(<EntityDrawerState state="error" onRetry={vi.fn()} />);
    expect(screen.getByRole('alert', { name: "Couldn't load" })).toBe(region);
  });

  it('puts the action of the consumer over retry on error', () => {
    const onRetry = vi.fn();
    render(
      <EntityDrawerState
        state="error"
        onRetry={onRetry}
        retryLabel="Повторить"
        action={<Button variant="secondary">Открыть в вики</Button>}
      />,
    );

    expect(screen.getByRole('button', { name: 'Открыть в вики' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Повторить' })).toBeNull();
  });

  it('paints retry with the default tone (K-43: --ink)', () => {
    render(<EntityDrawerState state="error" onRetry={vi.fn()} retryLabel="Повторить" />);

    expect(screen.getByRole('button', { name: 'Повторить' })).not.toHaveClass(
      buttonClassNames.toneMuted,
    );
  });

  // WK-32.10, WK-32.15: шапка сущности над панелью — слот потребителя.
  it('puts the header of the entity over the panel next to close', () => {
    const { container } = render(
      <EntityDrawerState
        state="empty"
        title="Страница пуста"
        header={<h2>Ретро октября</h2>}
        onClose={vi.fn()}
        closeLabel="Закрыть"
      />,
    );

    const head = container.querySelector(`.${cls.head}`) as HTMLElement;
    expect(head.querySelector(`.${cls.header}`)).toHaveTextContent('Ретро октября');
    expect(head).toContainElement(screen.getByRole('button', { name: /Закрыть/ }));
  });

  // Шапка с «Открыть в вики» — вне живого региона: при смене состояния её не
  // зачитывают. Заголовок сущности — в шапке, у панели второго h2 нет (EntityDrawer).
  it('keeps the header out of the live region and out of a second h2', () => {
    const { container } = render(
      <EntityDrawerState
        state="trashed"
        title="Страница в корзине"
        header={
          <>
            <h2>Ретро сентября</h2>
            <Button variant="secondary">Открыть в вики</Button>
          </>
        }
        onClose={vi.fn()}
        closeLabel="Закрыть"
      />,
    );

    const status = screen.getByRole('status', { name: 'Страница в корзине' });
    const header = container.querySelector(`.${cls.header}`) as HTMLElement;
    expect(status).not.toContainElement(header);
    expect(header).not.toContainElement(status);
    // Ни одного живого региона вокруг шапки — и на корне тоже.
    expect(header.closest('[role="status"], [role="alert"]')).toBeNull();
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(status).not.toHaveTextContent('Открыть в вики');
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Ретро сентября');
  });
});
