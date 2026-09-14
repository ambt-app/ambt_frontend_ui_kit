import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { cardClassNames } from '../../../core';
import { Card, CardActions } from '../index';

describe('Card', () => {
  it('renders the title and content', () => {
    render(
      <Card title="Title">
        <span>Body</span>
      </Card>,
    );

    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
    expect(screen.getByText('Title').tagName).toBe('P');
    expect(screen.getByText('Title').className).toBe(cardClassNames.title);
    expect(screen.getByText('Body').parentElement?.className).toBe(cardClassNames.content);
  });

  it('omits the title block when title is not passed', () => {
    const { container } = render(
      <Card>
        <span>Body</span>
      </Card>,
    );

    expect(container.querySelector(`.${cardClassNames.header}`)).toBeNull();
    expect(container.querySelector(`.${cardClassNames.title}`)).toBeNull();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('omits the content block when children are absent', () => {
    const { container } = render(<Card title="Title" />);

    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(container.querySelector(`.${cardClassNames.content}`)).toBeNull();
  });

  it('merges the consumer className onto the root', () => {
    const { container } = render(<Card title="Title" className="dashboard-card" />);

    expect(container.firstElementChild).toHaveClass(cardClassNames.root, 'dashboard-card');
  });

  it('renders actions next to the title', () => {
    const { container } = render(
      <Card title="Title" actions={<button type="button">Edit</button>}>
        <span>Body</span>
      </Card>,
    );

    expect(container.querySelector(`.${cardClassNames.header}`)).not.toBeNull();
    expect(container.querySelector(`.${cardClassNames.actions}`)).toHaveTextContent('Edit');
  });

  it('renders the header with only actions and no title', () => {
    const { container } = render(
      <Card actions={<button type="button">Edit</button>}>
        <span>Body</span>
      </Card>,
    );

    expect(container.querySelector(`.${cardClassNames.title}`)).toBeNull();
    expect(container.querySelector(`.${cardClassNames.actions}`)).toHaveTextContent('Edit');
  });

  it('marks the root interactive only when asked', () => {
    const { container, rerender } = render(<Card title="Title" />);

    expect(container.firstElementChild).not.toHaveClass(cardClassNames.interactive);

    rerender(<Card title="Title" interactive />);

    expect(container.firstElementChild).toHaveClass(
      cardClassNames.root,
      cardClassNames.interactive,
    );
  });

  it('marks the root compact only when asked', () => {
    const { container, rerender } = render(<Card title="Title" />);

    expect(container.firstElementChild).not.toHaveClass(cardClassNames.compact);

    rerender(<Card title="Title" compact />);

    expect(container.firstElementChild).toHaveClass(cardClassNames.root, cardClassNames.compact);
  });

  it('renders titleAs="div" instead of the default p', () => {
    render(<Card title="Title" titleAs="div" />);

    expect(screen.getByText('Title').tagName).toBe('DIV');
  });

  // Ось без модификатора бесполезна: стили прячут действия только под ним.
  it('marks the root actions-on-hover only when asked', () => {
    const { container, rerender } = render(<Card title="Title" />);

    expect(container.firstElementChild).not.toHaveClass(cardClassNames.actionsOnHover);

    rerender(<Card title="Title" actionsOnHover />);

    expect(container.firstElementChild).toHaveClass(
      cardClassNames.root,
      cardClassNames.actionsOnHover,
    );
  });

  // Меню открыто, указатель ушёл в поповер — «⋯» остаётся видимой
  // (прототип :2520, :2532). Переключение туда и обратно, а не два рендера:
  // так живёт трекер, меню открывается и закрывается на той же карточке.
  it('keeps actions visible while they are active and hides them again after', () => {
    const { container, rerender } = render(
      <Card actionsOnHover actionsActive>
        <span>Body</span>
      </Card>,
    );

    expect(container.firstElementChild).not.toHaveClass(cardClassNames.actionsOnHover);

    rerender(
      <Card actionsOnHover actionsActive={false}>
        <span>Body</span>
      </Card>,
    );

    expect(container.firstElementChild).toHaveClass(cardClassNames.actionsOnHover);
  });

  // Полная строка: toHaveClass прошёл бы и при классе потребителя не последним.
  it('keeps the consumer className last with every axis on', () => {
    const { container } = render(
      <Card interactive compact actionsOnHover className="kanban-card">
        <span>Body</span>
      </Card>,
    );

    expect(container.firstElementChild?.getAttribute('class')).toBe(
      `${cardClassNames.root} ${cardClassNames.interactive} ${cardClassNames.compact} ${cardClassNames.actionsOnHover} kanban-card`,
    );
  });
});

describe('CardActions', () => {
  // Класс слота шапки — на обёртке в содержимом: стили оси ищут именно его.
  it('wraps content actions in a span with the actions class', () => {
    render(
      <Card actionsOnHover>
        <div>
          <span>DEV-14</span>
          <CardActions>
            <button type="button">More</button>
          </CardActions>
        </div>
      </Card>,
    );

    const wrapper = screen.getByRole('button', { name: 'More' }).parentElement;

    expect(wrapper?.tagName).toBe('SPAN');
    expect(wrapper?.getAttribute('class')).toBe(cardClassNames.actions);
  });

  it('passes attributes through and keeps the consumer className last', () => {
    render(
      <CardActions className="card-menu" data-testid="actions" aria-label="Task actions">
        <button type="button">More</button>
      </CardActions>,
    );

    const wrapper = screen.getByTestId('actions');

    expect(wrapper.getAttribute('class')).toBe(`${cardClassNames.actions} card-menu`);
    expect(wrapper).toHaveAttribute('aria-label', 'Task actions');
  });
});
