import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fieldButtonClassNames } from '../../../core';
import { FieldButton } from '../FieldButton';

describe('FieldButton', () => {
  it('renders a plain button with label and value', () => {
    render(<FieldButton label="Доска" value="Разработка" />);

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass(fieldButtonClassNames.root, fieldButtonClassNames.normal);
    expect(screen.getByText('Доска')).toHaveClass(fieldButtonClassNames.label);
    expect(screen.getByText('Разработка')).toHaveClass(fieldButtonClassNames.value);
  });

  // Без aria-hidden каретка вошла бы в имя: «Доска Разработка ▾».
  it('keeps the caret out of the accessible name', () => {
    render(<FieldButton label="Доска" value="Разработка" />);

    expect(screen.getByRole('button', { name: 'Доска Разработка' })).toBeInTheDocument();
    expect(screen.getByText('▾')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders a node value', () => {
    render(<FieldButton label="Исполнитель" value={<strong>А. Соколов</strong>} />);

    expect(screen.getByText('А. Соколов').tagName).toBe('STRONG');
  });

  it('announces a closed dialog popup by default', () => {
    render(<FieldButton label="Доска" value="Разработка" />);

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).not.toHaveClass(fieldButtonClassNames.expanded);
  });

  it('passes the listbox popup kind', () => {
    render(<FieldButton label="Доска" value="Разработка" haspopup="listbox" />);

    expect(screen.getByRole('button')).toHaveAttribute('aria-haspopup', 'listbox');
  });

  it('marks the open popover', () => {
    render(<FieldButton label="Доска" value="Разработка" expanded />);

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveClass(fieldButtonClassNames.expanded);
  });

  it('applies tone and mono', () => {
    render(<FieldButton label="Метка" value="backend" tone="muted" mono />);

    expect(screen.getByRole('button')).toHaveClass(
      fieldButtonClassNames.muted,
      fieldButtonClassNames.mono,
    );
  });

  it('calls onClick', async () => {
    const onClick = vi.fn();
    render(<FieldButton label="Доска" value="Разработка" onClick={onClick} />);

    await userEvent.click(screen.getByRole('button'));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  // Якорь поповера: в React 19 ref — обычный проп, без forwardRef.
  it('hands the button element to the ref prop', () => {
    const ref = createRef<HTMLElement>();
    render(<FieldButton ref={ref} label="Доска" value="Разработка" />);

    expect(ref.current).toBe(screen.getByRole('button'));
  });

  it('disables the button natively', async () => {
    const onClick = vi.fn();
    render(<FieldButton label="Доска" value="Разработка" disabled onClick={onClick} />);

    await userEvent.click(screen.getByRole('button'));

    expect(screen.getByRole('button')).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  // Архивная задача: не кнопка, без каретки, щелчок ничего не делает. Трекер
  // передаёт `disabled` вместе с `readOnly` (архив или мутация в полёте) —
  // на статичный div атрибут протечь не должен.
  it('renders read-only as a static tile', async () => {
    const onClick = vi.fn();
    const ref = createRef<HTMLElement>();
    render(
      <FieldButton
        ref={ref}
        label="Доска"
        value="Разработка"
        readOnly
        expanded
        disabled
        onClick={onClick}
      />,
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText('▾')).not.toBeInTheDocument();

    const tile = screen.getByText('Разработка').closest(`.${fieldButtonClassNames.root}`);
    expect(tile?.tagName).toBe('DIV');
    expect(tile).toHaveClass(fieldButtonClassNames.readOnly);
    expect(tile).not.toHaveAttribute('aria-expanded');
    expect(tile).not.toHaveAttribute('aria-haspopup');
    expect(tile).not.toHaveAttribute('disabled');
    expect(ref.current).toBe(tile);

    await userEvent.click(screen.getByText('Разработка'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('merges the consumer className and attributes onto the root', () => {
    render(<FieldButton label="Доска" value="Разработка" className="task-prop" id="board" />);

    const button = screen.getByRole('button');
    expect(button).toHaveClass('task-prop');
    expect(button).toHaveAttribute('id', 'board');
  });
});
