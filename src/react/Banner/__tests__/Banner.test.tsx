import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bannerClassNames } from '../../../core';
import { Banner } from '../Banner';

describe('Banner', () => {
  it('renders title and description', () => {
    render(<Banner title="Заголовок" description="Пояснение" />);

    expect(screen.getByText('Заголовок')).toBeInTheDocument();
    expect(screen.getByText('Пояснение')).toBeInTheDocument();
  });

  it('defaults to the info tone and the status role', () => {
    render(<Banner title="Заголовок" />);

    const node = screen.getByRole('status');
    expect(node).toHaveClass(bannerClassNames.root, bannerClassNames.info);
  });

  it('reads danger out loud', () => {
    render(<Banner tone="danger" title="Отказ" />);

    expect(screen.getByRole('alert')).toHaveClass(bannerClassNames.danger);
  });

  // Справочная плашка без статуса: читается вежливо, как info.
  it('renders the neutral tone politely', () => {
    render(<Banner tone="neutral" description="Архив хранится 90 дней" icon={<span>◷</span>} />);

    expect(screen.getByRole('status')).toHaveClass(bannerClassNames.root, bannerClassNames.neutral);
  });

  it('renders the action only when passed', () => {
    const { rerender } = render(<Banner title="Заголовок" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    rerender(<Banner title="Заголовок" action={<button type="button">Восстановить</button>} />);
    expect(screen.getByRole('button', { name: 'Восстановить' })).toBeInTheDocument();
  });

  // K-26: «не правит с 14:20» — рамка --warn, читается вежливо.
  it('renders the page notice with the attention border', () => {
    const { rerender } = render(
      <Banner tone="notice" title="Сейчас правит К. Кузнецова · с 14:05" icon={<span>КК</span>} />,
    );
    expect(screen.getByRole('status')).toHaveClass(bannerClassNames.notice);
    expect(screen.getByRole('status')).not.toHaveClass(bannerClassNames.attention);

    rerender(
      <Banner
        tone="notice"
        attention
        title="К. Кузнецова не правит с 14:20"
        action={<button type="button">Забрать правку</button>}
      />,
    );
    expect(screen.getByRole('status')).toHaveClass(bannerClassNames.attention);
    expect(screen.getByRole('button', { name: 'Забрать правку' })).toBeInTheDocument();
  });

  // ADR-105, решение 3: «Новые сообщения с 09:12» с двумя действиями справа.
  it('renders the unread bar with its actions', () => {
    render(
      <Banner
        tone="unread"
        title="Новые сообщения с 09:12"
        action={
          <>
            <button type="button">Перейти</button>
            <button type="button">Отметить прочитанным</button>
          </>
        }
      />,
    );

    const bar = screen.getByRole('status');
    expect(bar).toHaveClass(bannerClassNames.unread);
    expect(screen.getByText('Новые сообщения с 09:12')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Перейти' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Отметить прочитанным' })).toBeInTheDocument();
  });
});
