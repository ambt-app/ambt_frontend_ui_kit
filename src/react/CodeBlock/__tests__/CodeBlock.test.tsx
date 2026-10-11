import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COPY_FEEDBACK_MS, codeBlockClassNames } from '../../../core';
import { CodeBlock } from '../CodeBlock';

const CURSOR = `{
  "mcpServers": {
    "ambt": {
      "url": "https://ambt.app/api/mcp",
      "headers": { "Authorization": "Bearer \${env:AMBT_PAT}" }
    }
  }
}`;

const labels = {
  copyLabel: 'Копировать',
  copiedLabel: 'Скопировано',
  copyAriaLabel: 'Копировать настройки',
  copiedAriaLabel: 'Настройки скопированы',
};

const setClipboard = (value: unknown): void => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
};

describe('CodeBlock (react)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    setClipboard(undefined);
    window.getSelection()?.removeAllRanges();
  });

  // K-35: шапка с подписью и «Копировать», ниже код как есть, в фокусе с клавиатуры.
  it('shows the caption, the copy button and the code as is', () => {
    const { container } = render(
      <CodeBlock {...labels} caption="~/.cursor/mcp.json" code={CURSOR} />,
    );

    const code = container.querySelector('pre');
    expect(code).toHaveClass(codeBlockClassNames.code);
    expect(code?.textContent).toBe(CURSOR);
    expect(code).toHaveAttribute('tabindex', '0');
    expect(screen.getByText('~/.cursor/mcp.json')).toHaveClass(codeBlockClassNames.caption);
    expect(screen.getByRole('button', { name: 'Копировать настройки' })).toBeInTheDocument();
  });

  it('copies the code and says so for two seconds', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const onCopyResult = vi.fn();
    render(<CodeBlock {...labels} code={CURSOR} onCopyResult={onCopyResult} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Копировать настройки' }));
    });

    expect(writeText).toHaveBeenCalledWith(CURSOR);
    expect(onCopyResult).toHaveBeenCalledExactlyOnceWith('copied');
    expect(screen.getByRole('button', { name: 'Настройки скопированы' })).toHaveClass(
      codeBlockClassNames.buttonCopied,
    );

    act(() => {
      vi.advanceTimersByTime(COPY_FEEDBACK_MS);
    });
    expect(screen.getByRole('button', { name: 'Копировать настройки' })).toBeInTheDocument();
  });

  // Буфер недоступен — код выделен и в фокусе, строки нет (ответ 4 владельца).
  it('selects the code when the clipboard fails', async () => {
    setClipboard(undefined);
    const onCopyResult = vi.fn();
    const { container } = render(
      <CodeBlock {...labels} code={CURSOR} onCopyResult={onCopyResult} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Копировать настройки' }));
    });

    expect(onCopyResult).toHaveBeenCalledExactlyOnceWith('failed');
    expect(container.querySelector('pre')).toHaveFocus();
    expect(window.getSelection()?.toString()).toBe(CURSOR);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
