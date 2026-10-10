import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COPY_FEEDBACK_MS, copyFieldClassNames } from '../../../core';
import { CopyField } from '../CopyField';
import type { CopyFieldProps } from '../model/types';

const TOKEN = 'ambt_pat_6V3QK7RZTW2MJXN4HF7PBDC5YAGQRM2KD';
const NOTICE = 'Буфер обмена недоступен. Скопируйте токен вручную — второй раз он не покажется.';

const labels: Partial<CopyFieldProps> = {
  label: 'Токен',
  copyLabel: 'Копировать',
  copiedLabel: 'Скопировано',
  copyAriaLabel: 'Копировать токен',
  copiedAriaLabel: 'Токен скопирован',
};

const setClipboard = (value: unknown): void => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
};

/** Нажатие и ответ буфера — промис копирования досчитывается внутри `act`. */
const clickCopy = async (name: string): Promise<void> => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};

describe('CopyField (react)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    setClipboard(undefined);
    window.getSelection()?.removeAllRanges();
  });

  // K-34: значение только для чтения, названное подписью, и «Копировать» рядом.
  it('shows the value as a read-only textbox named by the label', () => {
    render(<CopyField {...labels} value={TOKEN} />);

    const value = screen.getByRole('textbox', { name: 'Токен' });
    expect(value).toHaveAttribute('aria-readonly', 'true');
    expect(value).toHaveTextContent(TOKEN);
    expect(value).toHaveClass(copyFieldClassNames.value);
    expect(screen.getByRole('button', { name: 'Копировать токен' })).toHaveTextContent(
      'Копировать',
    );
  });

  // K-34: «Скопировано» с галочкой --ok держится 2 секунды.
  it('copies the value and says so for two seconds', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const onCopyResult = vi.fn();
    render(<CopyField {...labels} value={TOKEN} onCopyResult={onCopyResult} />);

    await clickCopy('Копировать токен');

    expect(writeText).toHaveBeenCalledWith(TOKEN);
    expect(onCopyResult).toHaveBeenCalledExactlyOnceWith('copied');
    const button = screen.getByRole('button', { name: 'Токен скопирован' });
    expect(button).toHaveTextContent('Скопировано');
    expect(button).toHaveClass(copyFieldClassNames.buttonCopied);
    expect(screen.getByRole('status')).toHaveTextContent('Токен скопирован');

    act(() => {
      vi.advanceTimersByTime(COPY_FEEDBACK_MS - 1);
    });
    expect(screen.getByRole('button', { name: 'Токен скопирован' })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByRole('button', { name: 'Копировать токен' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  // NF-13.17: буфер недоступен — строка над полем, значение в фокусе и выделено.
  it('selects the value and shows the notice when the clipboard fails', async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new DOMException('denied')) });
    const onCopyResult = vi.fn();
    const { container } = render(
      <CopyField
        {...labels}
        value={TOKEN}
        clipboardErrorText={NOTICE}
        onCopyResult={onCopyResult}
      />,
    );
    expect(screen.queryByRole('alert')).toBeNull();

    await clickCopy('Копировать токен');

    expect(onCopyResult).toHaveBeenCalledExactlyOnceWith('failed');
    expect(screen.getByRole('alert')).toHaveTextContent(NOTICE);
    expect(screen.getByRole('textbox', { name: 'Токен' })).toHaveFocus();
    expect(window.getSelection()?.toString()).toBe(TOKEN);
    expect(container.firstChild).toHaveClass(copyFieldClassNames.failed);
  });

  // Адрес MCP-сервера: при отказе без строки — только выделение (ответ 4 владельца).
  it('only selects without a notice text', async () => {
    setClipboard(undefined);
    render(<CopyField {...labels} label="Адрес MCP-сервера" value="https://ambt.app/api/mcp" />);

    await clickCopy('Копировать токен');

    expect(screen.queryByRole('alert')).toBeNull();
    expect(window.getSelection()?.toString()).toBe('https://ambt.app/api/mcp');
  });

  it('returns to rest for a new value', async () => {
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    const { rerender } = render(<CopyField {...labels} value={TOKEN} />);
    await clickCopy('Копировать токен');

    rerender(<CopyField {...labels} value="ambt_pat_OTHER" />);

    expect(screen.getByRole('button', { name: 'Копировать токен' })).toBeInTheDocument();
  });

  it('passes other attributes to the root', () => {
    const { container } = render(<CopyField value={TOKEN} className="extra" data-testid="field" />);

    expect(container.firstChild).toHaveClass(copyFieldClassNames.root, 'extra');
    expect(screen.getByTestId('field')).toBe(container.firstChild);
    // Умолчания — английские: подписи передаёт потребитель из своего i18n.
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
  });
});
