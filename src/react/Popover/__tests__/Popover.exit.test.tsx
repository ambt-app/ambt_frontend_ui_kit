import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sheetClassNames } from '../../../core';
import { Select } from '../../Select';
import { Popover } from '../Popover';

/**
 * Подписанный выход из листа поповера (K-09, ADR-061 решение 7): видимой
 * «Закрыть» нет, но скринридеру на таче лист есть чем закрыть.
 */

const makeAnchor = (): HTMLButtonElement => {
  const anchor = document.createElement('button');
  anchor.type = 'button';
  anchor.textContent = 'Исполнитель';
  document.body.append(anchor);
  return anchor;
};

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('Popover sheet exit (react)', () => {
  it('names the exit by closeLabel and asks to close as a tap outside does', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Popover
        open
        anchor={makeAnchor()}
        width={280}
        label="Исполнитель"
        presentation="sheet"
        closeLabel="Закрыть"
        onClose={onClose}
      >
        <button type="button">Аня</button>
      </Popover>,
    );

    const exit = screen.getByRole('button', { name: 'Закрыть' });

    expect(exit).toHaveClass(sheetClassNames.exit);
    expect(exit.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    await user.click(exit);
    expect(onClose).toHaveBeenCalledExactlyOnceWith('outside');
  });

  // Умолчание кита английское: подпись из i18n передаёт потребитель.
  it('falls back to the English label', () => {
    render(
      <Popover
        open
        anchor={makeAnchor()}
        width={280}
        label="Метка"
        presentation="sheet"
        onClose={vi.fn()}
      >
        <span>Метки</span>
      </Popover>,
    );

    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('draws no exit in the panel', () => {
    render(
      <Popover
        open
        anchor={makeAnchor()}
        width={280}
        label="Метка"
        presentation="panel"
        onClose={vi.fn()}
      >
        <span>Метки</span>
      </Popover>,
    );

    expect(document.querySelector(`.${sheetClassNames.exit}`)).toBeNull();
  });

  // Встроенный список выход берёт у поповера: в листе он один.
  it('keeps a single exit for an embedded select in the sheet', () => {
    render(
      <Popover
        open
        anchor={makeAnchor()}
        width={280}
        label="Исполнитель"
        presentation="sheet"
        closeLabel="Закрыть"
        onClose={vi.fn()}
      >
        <Select
          embedded
          aria-label="Исполнитель"
          closeLabel="Не тот выход"
          options={[{ value: 'anya', label: 'Аня' }]}
        />
      </Popover>,
    );

    expect(document.querySelectorAll(`.${sheetClassNames.exit}`)).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Не тот выход' })).toBeNull();
  });

  it('returns the focus to the anchor once the exit closed the sheet', async () => {
    const user = userEvent.setup();
    const anchor = makeAnchor();
    anchor.focus();
    const Harness = ({ open }: { open: boolean }) => (
      <Popover
        open={open}
        anchor={anchor}
        width={280}
        label="Исполнитель"
        presentation="sheet"
        onClose={() => rerender(<Harness open={false} />)}
      >
        <button type="button">Аня</button>
      </Popover>
    );
    const { rerender } = render(<Harness open />);

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(anchor).toHaveFocus();
  });

  // Смена вида (поворот, граница 768) снимает выход вместе с фокусом: фокус
  // ставится заново, в панель, а не остаётся в `body` вне модального поповера.
  it('puts the focus back into the panel when the sheet with the focused exit becomes a panel', async () => {
    const anchor = makeAnchor();
    const Picker = ({ presentation }: { presentation: 'panel' | 'sheet' }) => (
      <Popover
        open
        anchor={anchor}
        width={280}
        label="Исполнитель"
        presentation={presentation}
        onClose={vi.fn()}
      >
        <button type="button">Аня</button>
      </Popover>
    );
    const { rerender } = render(<Picker presentation="sheet" />);
    screen.getByRole('button', { name: 'Close' }).focus();

    rerender(<Picker presentation="panel" />);

    await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus());
  });

  // Фокус, оставшийся внутри, смена вида не трогает.
  it('keeps the focus on content that stays when the view changes', () => {
    const anchor = makeAnchor();
    const Picker = ({ presentation }: { presentation: 'panel' | 'sheet' }) => (
      <Popover
        open
        anchor={anchor}
        width={280}
        label="Исполнитель"
        presentation={presentation}
        onClose={vi.fn()}
      >
        <button type="button">Аня</button>
      </Popover>
    );
    const { rerender } = render(<Picker presentation="sheet" />);
    const row = screen.getByRole('button', { name: 'Аня' });
    row.focus();

    rerender(<Picker presentation="panel" />);

    expect(screen.getByRole('button', { name: 'Аня' })).toHaveFocus();
  });
});
