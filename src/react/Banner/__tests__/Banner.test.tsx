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

  it('renders the action only when passed', () => {
    const { rerender } = render(<Banner title="Заголовок" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    rerender(<Banner title="Заголовок" action={<button type="button">Восстановить</button>} />);
    expect(screen.getByRole('button', { name: 'Восстановить' })).toBeInTheDocument();
  });
});
