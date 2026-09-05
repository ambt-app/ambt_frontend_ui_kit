import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { cardClassNames } from '../../../core';
import { Card } from '../Card';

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
});
