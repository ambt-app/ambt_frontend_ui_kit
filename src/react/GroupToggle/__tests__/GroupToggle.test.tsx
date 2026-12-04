import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { groupToggleClassNames as c } from '../../../core';
import { Avatar } from '../../Avatar';
import { GroupToggle } from '../GroupToggle';

describe('GroupToggle', () => {
  it('кнопка с aria-expanded; имя — подпись, пометка и число', () => {
    const onExpandedChange = vi.fn();
    render(
      <GroupToggle
        expanded
        onExpandedChange={onExpandedChange}
        label="К. Кузнецова"
        tag="вы"
        count="14"
        leading={<Avatar size={22}>КК</Avatar>}
      />,
    );

    const button = screen.getByRole('button', { name: 'К. Кузнецова вы 14' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveClass(c.root, c.table);
    fireEvent.click(button);
    expect(onExpandedChange).toHaveBeenCalledWith(false);
  });

  it('свёрнутая над карточками раскрывается', () => {
    const onExpandedChange = vi.fn();
    render(
      <GroupToggle
        expanded={false}
        variant="card"
        onExpandedChange={onExpandedChange}
        label="Готово"
        count="12"
        dot="done"
      />,
    );

    const button = screen.getByRole('button', { name: 'Готово 12', expanded: false });
    expect(button).toHaveClass(c.card, c.collapsed);
    expect(button.querySelector(`.${c.dotDone}`)).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(button);
    expect(onExpandedChange).toHaveBeenCalledWith(true);
  });

  it('точка вытесняет leading; preventDefault отменяет свёртку', () => {
    const onExpandedChange = vi.fn();
    const { container } = render(
      <GroupToggle
        expanded
        label="В работе"
        count="9"
        dot="progress"
        leading={<span data-testid="lead" />}
        onExpandedChange={onExpandedChange}
        onClick={(event) => event.preventDefault()}
      />,
    );

    expect(screen.queryByTestId('lead')).toBeNull();
    expect(container.querySelector(`.${c.dotProgress}`)).not.toBeNull();
    fireEvent.click(screen.getByRole('button'));
    expect(onExpandedChange).not.toHaveBeenCalled();
  });
});
