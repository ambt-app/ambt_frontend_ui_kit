import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { searchFieldClassNames } from '../../../core/SearchField';
import { SearchField } from '../SearchField';

describe('SearchField', () => {
  it('is a searchbox named by aria-label', () => {
    render(<SearchField aria-label="Поиск по чату" value="" onChange={() => undefined} />);

    expect(screen.getByRole('searchbox', { name: 'Поиск по чату' })).toBeInTheDocument();
  });

  it('hides the lens from assistive tech', () => {
    const { container } = render(
      <SearchField aria-label="Поиск" value="" onChange={() => undefined} />,
    );

    expect(container.querySelector(`.${searchFieldClassNames.icon}`)).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('shows the clear button only with text and a handler', () => {
    const { rerender } = render(
      <SearchField aria-label="Поиск" value="релиз" onChange={() => undefined} />,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    rerender(
      <SearchField
        aria-label="Поиск"
        value=""
        onClear={() => undefined}
        onChange={() => undefined}
      />,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    rerender(
      <SearchField
        aria-label="Поиск"
        value="релиз"
        clearLabel="Очистить"
        onClear={() => undefined}
        onChange={() => undefined}
      />,
    );
    expect(screen.getByRole('button', { name: 'Очистить' })).toBeInTheDocument();
  });

  it('clears and returns focus to the field', async () => {
    const user = userEvent.setup();
    const Harness = () => {
      const [value, setValue] = useState('релиз');
      return (
        <SearchField
          aria-label="Поиск"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onClear={() => setValue('')}
        />
      );
    };
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    const field = screen.getByRole('searchbox');
    expect(field).toHaveValue('');
    expect(field).toHaveFocus();
  });

  it('types through onChange and forwards the ref to the input', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const ref = createRef<HTMLInputElement>();
    render(<SearchField ref={ref} aria-label="Поиск" value="" onChange={onChange} />);

    await user.type(screen.getByRole('searchbox'), 'р');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(ref.current).toBe(screen.getByRole('searchbox'));
  });

  it('supports the callback ref too', () => {
    const ref = vi.fn();
    render(<SearchField ref={ref} aria-label="Поиск" value="" onChange={() => undefined} />);

    expect(ref).toHaveBeenCalledWith(screen.getByRole('searchbox'));
  });

  it('applies size and className to the frame', () => {
    const { container } = render(
      <SearchField
        size="sm"
        className="find__q"
        aria-label="Поиск"
        value=""
        onChange={() => undefined}
      />,
    );

    expect(container.firstElementChild).toHaveClass(
      searchFieldClassNames.root,
      searchFieldClassNames.sm,
      'find__q',
    );
  });
});
