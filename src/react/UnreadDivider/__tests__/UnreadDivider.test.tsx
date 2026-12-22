import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { unreadDividerClassNames } from '../../../core';
import { UnreadDivider } from '../UnreadDivider';

describe('UnreadDivider', () => {
  it('is a separator named by its label', () => {
    render(<UnreadDivider label="Новые сообщения" />);

    const divider = screen.getByRole('separator', { name: 'Новые сообщения' });
    expect(divider).toHaveClass(unreadDividerClassNames.root);
    expect(divider).toHaveTextContent('Новые сообщения');
  });

  it('hides the line from assistive tech', () => {
    const { container } = render(<UnreadDivider label="New messages" />);

    expect(container.querySelector(`.${unreadDividerClassNames.line}`)).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('keeps the name when the label content is replaced', () => {
    render(
      <UnreadDivider label="Новые сообщения">
        <b>Новые · 3</b>
      </UnreadDivider>,
    );

    expect(screen.getByRole('separator', { name: 'Новые сообщения' })).toHaveTextContent(
      'Новые · 3',
    );
  });

  it('merges the consumer className', () => {
    render(<UnreadDivider label="x" className="feed-new" />);

    expect(screen.getByRole('separator')).toHaveClass('feed-new');
  });
});
