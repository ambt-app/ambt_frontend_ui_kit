import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Tooltip } from '../Tooltip';

describe('Tooltip', () => {
  it('describes the wrapped control and shows on its focus', () => {
    render(
      <Tooltip content="Ждём доступ" className="own" data-testid="root">
        <button type="button">Помеха</button>
      </Tooltip>,
    );
    const button = screen.getByRole('button', { name: 'Помеха' });
    expect(button).toHaveAccessibleDescription('Ждём доступ');
    expect(screen.getByTestId('root')).toHaveClass('ambt-tooltip', 'own');
    expect(screen.queryByRole('tooltip')).toBeNull();
    act(() => button.focus());
    expect(screen.getByRole('tooltip')).toHaveTextContent('Ждём доступ');
    act(() => button.blur());
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('belongs to the card when the card takes the focus', () => {
    const Card = () => {
      const [card, setCard] = useState<HTMLElement | null>(null);
      return (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: карточка доски — article с фокусом
        <article ref={setCard} tabIndex={0} aria-label="DEV-23">
          <Tooltip content="Ждём доступ" focusTarget={card}>
            <span role="img" aria-label="С помехой" />
          </Tooltip>
        </article>
      );
    };
    const { unmount } = render(<Card />);
    const card = screen.getByRole('article');
    expect(card).toHaveAccessibleDescription('Ждём доступ');
    expect(screen.getByRole('img')).not.toHaveAttribute('aria-describedby');
    // jsdom считает :focus-visible у article по памяти прошлых тестов.
    vi.spyOn(card, 'matches').mockReturnValue(true);
    act(() => card.focus());
    expect(screen.getByRole('tooltip')).toBeVisible();
    unmount();
  });
});
