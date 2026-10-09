import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { textareaClassNames } from '../../../core';
import { Textarea } from '../Textarea';

describe('Textarea', () => {
  // Якорь подсказки упоминаний (K-14): ссылка — на сам `<textarea>`.
  it('hands its ref to the textarea itself', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} aria-label="Комментарий" />);

    expect(ref.current).toBe(screen.getByRole('textbox', { name: 'Комментарий' }));
  });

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

  it('describes the control by its hint', () => {
    render(<Textarea label="Описание" hint="Markdown не поддерживается" />);

    const control = screen.getByLabelText('Описание');
    const hint = screen.getByText('Markdown не поддерживается');
    expect(hint).toHaveClass(textareaClassNames.hint);
    expect(control).toHaveAccessibleDescription('Markdown не поддерживается');
  });

  it('keeps the hint under the error and reads both after the consumer description', () => {
    render(
      <Textarea
        label="Описание"
        aria-describedby="task-note"
        error="Слишком коротко"
        hint="Markdown не поддерживается"
      />,
    );

    const control = screen.getByLabelText('Описание');
    const error = screen.getByRole('alert');
    const hint = screen.getByText('Markdown не поддерживается');
    expect(control).toHaveAttribute('aria-describedby', `task-note ${error.id} ${hint.id}`);
    expect(error.nextElementSibling).toBe(hint);
  });

  // `hint={cond && '…'}` даёт `false`: ни пустого узла, ни описания.
  it('renders nothing for an empty hint', () => {
    const { container } = render(<Textarea label="Описание" hint={false} />);

    expect(container.querySelector(`.${textareaClassNames.hint}`)).toBeNull();
    expect(screen.getByLabelText('Описание')).not.toHaveAttribute('aria-describedby');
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

describe('Textarea autoGrow', () => {
  // Поле комментария (NF-07): высота по тексту, без ручного ресайза.
  it('grows with the text and forgets the height once switched off', () => {
    const { rerender } = render(
      <Textarea aria-label="Комментарий" autoGrow rows={1} value="а" onChange={() => undefined} />,
    );
    const control = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(control).toHaveClass(textareaClassNames.controlAutoGrow);
    Object.defineProperty(control, 'scrollHeight', { configurable: true, value: 120 });

    rerender(
      <Textarea
        aria-label="Комментарий"
        autoGrow
        rows={1}
        value={'а\nб\nв'}
        onChange={() => undefined}
      />,
    );
    expect(control.style.height).toBe('120px');

    rerender(<Textarea aria-label="Комментарий" value={'а\nб\nв'} onChange={() => undefined} />);
    expect(control.style.height).toBe('');
    expect(control).not.toHaveClass(textareaClassNames.controlAutoGrow);
  });
});
