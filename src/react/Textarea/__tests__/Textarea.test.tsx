import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { textareaClassNames } from '../../../core';
import { Textarea } from '../Textarea';

describe('Textarea', () => {
  it('links the label to the control', () => {
    render(<Textarea label="Описание" />);

    expect(screen.getByLabelText('Описание')).toBeInstanceOf(HTMLTextAreaElement);
  });

  it('renders the error message and marks the control invalid', () => {
    render(<Textarea label="Описание" error="Слишком коротко" />);

    const control = screen.getByLabelText('Описание');
    expect(control).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Слишком коротко');
  });

  it('disables the control', () => {
    render(<Textarea label="Описание" disabled />);

    expect(screen.getByLabelText('Описание')).toBeDisabled();
  });

  it('merges the consumer className onto the root', () => {
    const { container } = render(<Textarea className="task-description" />);

    expect(container.firstElementChild).toHaveClass(textareaClassNames.root, 'task-description');
  });
});
