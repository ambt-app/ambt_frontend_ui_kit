import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { tooltipClassNames } from '../../../core/Tooltip';
import { Tooltip } from '../Tooltip';

describe('Tooltip', () => {
  it('renders the hint text', () => {
    render(<Tooltip>В колонке есть задачи, включая архивные</Tooltip>);

    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'В колонке есть задачи, включая архивные',
    );
  });

  it('applies the root class', () => {
    render(<Tooltip>Нет прав</Tooltip>);

    expect(screen.getByRole('tooltip')).toHaveClass(tooltipClassNames.root);
  });

  it('merges the consumer className onto the root, keeping it last', () => {
    render(<Tooltip className="menu-item-hint">Нет прав</Tooltip>);

    // Порядок важен: при равной специфичности перебить базовые правила
    // может только класс, который стоит последним.
    expect(screen.getByRole('tooltip').getAttribute('class')).toBe(
      `${tooltipClassNames.root} menu-item-hint`,
    );
  });

  it('keeps the tooltip role even if the consumer passes another one', () => {
    render(
      <Tooltip role="note" className="menu-item-hint">
        Нет прав
      </Tooltip>,
    );

    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('forwards the rest of the attributes to the root', () => {
    render(<Tooltip id="column-archive-hint">Нет прав</Tooltip>);

    expect(screen.getByRole('tooltip')).toHaveAttribute('id', 'column-archive-hint');
  });
});
