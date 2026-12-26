import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { findBarClassNames } from '../../../core/FindBar';
import { FindBar } from '../FindBar';

const setup = (props: Partial<React.ComponentProps<typeof FindBar>> = {}) => {
  const handlers = {
    onValueChange: vi.fn(),
    onPrev: vi.fn(),
    onNext: vi.fn(),
    onClose: vi.fn(),
    onAdvanced: vi.fn(),
  };
  const view = render(
    <FindBar
      label="Поиск в беседе"
      value="выкладк"
      status="1 из 7"
      prevLabel="Предыдущее совпадение (⇧Enter)"
      nextLabel="Следующее совпадение (Enter)"
      closeLabel="Закрыть поиск (Esc)"
      {...handlers}
      {...props}
    />,
  );
  return { ...handlers, ...view };
};

describe('FindBar', () => {
  it('is a search landmark with a named field', () => {
    setup();

    expect(screen.getByRole('search', { name: 'Поиск в беседе' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Поиск в беседе' })).toHaveValue('выкладк');
  });

  it('prints the status exactly as given, with no number formatting', () => {
    const { rerender } = setup({ status: '1 из 1000+' });
    expect(screen.getByRole('status')).toHaveTextContent(/^1 из 1000\+$/);

    rerender(<FindBar label="Поиск" value="а" onValueChange={() => undefined} status="1 из 20+" />);
    expect(screen.getByRole('status')).toHaveTextContent(/^1 из 20\+$/);
  });

  it('keeps the live region mounted without text, so the first state is announced', () => {
    const { rerender } = setup({ status: undefined });
    const region = screen.getByRole('status');
    expect(region).toBeEmptyDOMElement();

    rerender(
      <FindBar
        label="Поиск"
        value="в"
        onValueChange={() => undefined}
        status="Введите хотя бы 2 символа"
      />,
    );

    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent('Введите хотя бы 2 символа');
  });

  it('takes Enter and Esc from the browser: the default is prevented', () => {
    setup();
    const field = screen.getByRole('searchbox');

    expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false);
    expect(fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })).toBe(false);
    expect(fireEvent.keyDown(field, { key: 'Escape' })).toBe(false);
    expect(fireEvent.keyDown(field, { key: 'a' })).toBe(true);
  });

  it('paints "no matches" with the error tone', () => {
    setup({ status: 'Нет совпадений', statusTone: 'error' });

    expect(screen.getByRole('status')).toHaveClass(findBarClassNames.statusError);
  });

  it('reports typed text', async () => {
    const user = userEvent.setup();
    const { onValueChange } = setup({ value: '' });

    await user.type(screen.getByRole('searchbox'), 'р');

    expect(onValueChange).toHaveBeenCalledWith('р');
  });

  it('walks the matches with the arrows', async () => {
    const user = userEvent.setup();
    const { onPrev, onNext } = setup();

    await user.click(screen.getByRole('button', { name: 'Следующее совпадение (Enter)' }));
    await user.click(screen.getByRole('button', { name: 'Предыдущее совпадение (⇧Enter)' }));

    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onPrev).toHaveBeenCalledTimes(1);
  });

  it('Enter goes forward, Shift+Enter back, Esc closes', async () => {
    const user = userEvent.setup();
    const { onPrev, onNext, onClose } = setup();
    await user.click(screen.getByRole('searchbox'));

    await user.keyboard('{Enter}');
    await user.keyboard('{Shift>}{Enter}{/Shift}');
    await user.keyboard('{Escape}');

    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onPrev).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not walk by keys while the arrows are disabled, but Esc still closes', async () => {
    const user = userEvent.setup();
    const { onPrev, onNext, onClose } = setup({ navDisabled: true, status: 'Нет совпадений' });
    await user.click(screen.getByRole('searchbox'));

    await user.keyboard('{Enter}{Shift>}{Enter}{/Shift}{Escape}');

    expect(onNext).not.toHaveBeenCalled();
    expect(onPrev).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Следующее совпадение (Enter)' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Предыдущее совпадение (⇧Enter)' })).toBeDisabled();
  });

  it('leaves Enter to the consumer when it prevents the default in its own handler', async () => {
    const user = userEvent.setup();
    const { onNext } = setup({
      inputProps: { onKeyDown: (event) => event.preventDefault() },
    });
    await user.click(screen.getByRole('searchbox'));

    await user.keyboard('{Enter}');

    expect(onNext).not.toHaveBeenCalled();
  });

  it('closes with the ✕', async () => {
    const user = userEvent.setup();
    const { onClose } = setup();

    await user.click(screen.getByRole('button', { name: 'Закрыть поиск (Esc)' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('draws "Advanced search" as a button, or as a link with href, or not at all', async () => {
    const user = userEvent.setup();
    const { onAdvanced, rerender } = setup({ advancedLabel: 'Расширенный поиск' });

    await user.click(screen.getByRole('button', { name: 'Расширенный поиск' }));
    expect(onAdvanced).toHaveBeenCalledTimes(1);

    rerender(
      <FindBar
        label="Поиск в беседе"
        value="a"
        onValueChange={() => undefined}
        advancedLabel="Расширенный поиск"
        advancedHref="/c/search?q=a"
      />,
    );
    expect(screen.getByRole('link', { name: 'Расширенный поиск' })).toHaveAttribute(
      'href',
      '/c/search?q=a',
    );

    rerender(<FindBar label="Поиск в беседе" value="a" onValueChange={() => undefined} />);
    expect(screen.queryByText('Расширенный поиск')).not.toBeInTheDocument();
  });

  it('keeps the tab order: field, ↑, ↓, advanced, ✕', async () => {
    const user = userEvent.setup();
    setup({ advancedLabel: 'Расширенный поиск' });

    await user.tab();
    expect(screen.getByRole('searchbox')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Предыдущее совпадение (⇧Enter)' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Следующее совпадение (Enter)' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Расширенный поиск' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Закрыть поиск (Esc)' })).toHaveFocus();
  });

  it('hands the input ref out so ⌘F can focus the field', () => {
    const inputRef = createRef<HTMLInputElement>();
    setup({ inputRef });

    expect(inputRef.current).toBe(screen.getByRole('searchbox'));
  });

  it('uses the panel variant and merges className', () => {
    setup({ variant: 'panel', className: 'thread__find' });

    expect(screen.getByRole('search')).toHaveClass(
      findBarClassNames.root,
      findBarClassNames.panel,
      'thread__find',
    );
  });

  it('works as a controlled field', async () => {
    const user = userEvent.setup();
    const Harness = () => {
      const [value, setValue] = useState('');
      return <FindBar label="Поиск" value={value} onValueChange={setValue} />;
    };
    render(<Harness />);

    await user.type(screen.getByRole('searchbox'), 'релиз');

    expect(screen.getByRole('searchbox')).toHaveValue('релиз');
  });
});
