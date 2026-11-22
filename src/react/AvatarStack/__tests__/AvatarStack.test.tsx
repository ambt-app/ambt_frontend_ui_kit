import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { avatarClassNames, avatarStackClassNames } from '../../../core';
import { AvatarStack } from '../AvatarStack';

const PEOPLE = [
  { id: '1', name: 'К. Кузнецова', initials: 'КК' },
  { id: '2', name: 'Д. Соколова', initials: 'ДС' },
  { id: '3', name: 'М. Орлов', initials: 'МО' },
  { id: '4', name: 'Т. Алиев', initials: 'ТА' },
  { id: '5', name: 'Бывший участник', former: true },
];

const more = (count: number) => `и ещё ${count}`;

describe('AvatarStack', () => {
  it('draws three plates and +N, hidden from screen readers', () => {
    const { container } = render(
      <AvatarStack people={PEOPLE} label="Наблюдатели" formatOverflow={more} />,
    );

    const plates = container.querySelectorAll(`.${avatarStackClassNames.item}`);
    expect(plates).toHaveLength(4);
    expect([...plates].map((plate) => plate.textContent)).toStrictEqual(['КК', 'ДС', 'МО', '+2']);
    expect(plates[3]).toHaveClass(avatarClassNames.size26, avatarStackClassNames.more);
    for (const plate of plates) {
      expect(plate).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('is an image named by the label and the people', () => {
    render(<AvatarStack people={PEOPLE} label="Наблюдатели" formatOverflow={more} />);

    expect(
      screen.getByRole('img', {
        name: 'Наблюдатели: К. Кузнецова, Д. Соколова, М. Орлов и ещё 2',
      }),
    ).toHaveClass(avatarStackClassNames.root, avatarStackClassNames.ringPanel);
  });

  it('becomes a button with onClick and passes popup attributes', () => {
    const onClick = vi.fn();
    render(
      <AvatarStack
        people={PEOPLE.slice(0, 2)}
        label="Наблюдатели"
        onClick={onClick}
        aria-haspopup="dialog"
        aria-expanded={false}
      />,
    );

    const button = screen.getByRole('button', { name: 'Наблюдатели: К. Кузнецова, Д. Соколова' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveClass(avatarStackClassNames.interactive);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('shows the former member placeholder instead of initials', () => {
    const { container } = render(<AvatarStack people={PEOPLE.slice(4)} />);

    const plate = container.querySelector(`.${avatarStackClassNames.item}`);
    expect(plate).toHaveClass(avatarClassNames.former);
    expect(plate?.querySelector('svg')).not.toBeNull();
  });

  // NF-08.3: «Никто не следит».
  it('writes the empty text and keeps the button name', () => {
    render(
      <AvatarStack people={[]} label="Наблюдатели" emptyText="Никто не следит" onClick={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: 'Наблюдатели: Никто не следит' })).toHaveTextContent(
      'Никто не следит',
    );
  });

  it('renders plain text for an empty static stack and nothing without it', () => {
    const { container, rerender } = render(<AvatarStack people={[]} emptyText="Никто не следит" />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('Никто не следит')).toHaveClass(avatarStackClassNames.empty);

    rerender(<AvatarStack people={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('honours size, ring and max', () => {
    const { container } = render(<AvatarStack people={PEOPLE} size={24} ring="page" max={4} />);

    expect(container.firstChild).toHaveClass(avatarStackClassNames.ringPage);
    const plates = container.querySelectorAll(`.${avatarStackClassNames.item}`);
    expect(plates).toHaveLength(5);
    expect(plates[0]).toHaveClass(avatarClassNames.size24);
    expect(plates[4]).toHaveTextContent('+1');
  });
});
