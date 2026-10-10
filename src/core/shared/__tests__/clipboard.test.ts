import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  COPY_FEEDBACK_MS,
  resolveCopyButtonView,
  selectForManualCopy,
  writeClipboard,
} from '../clipboard';

const setClipboard = (value: unknown): void => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
};

describe('writeClipboard', () => {
  afterEach(() => {
    setClipboard(undefined);
  });

  it('writes the text and reports success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });

    await expect(writeClipboard('ambt_pat_X')).resolves.toBe('copied');
    expect(writeText).toHaveBeenCalledWith('ambt_pat_X');
  });

  // Буфер недоступен: страница без TLS, запрет браузера.
  it('fails without the API or when the browser refuses', async () => {
    setClipboard(undefined);
    await expect(writeClipboard('x')).resolves.toBe('failed');

    setClipboard({ writeText: vi.fn().mockRejectedValue(new DOMException('denied')) });
    await expect(writeClipboard('x')).resolves.toBe('failed');
  });
});

describe('selectForManualCopy', () => {
  it('focuses the node and selects all of its text', () => {
    const node = document.createElement('div');
    node.tabIndex = 0;
    node.textContent = 'https://ambt.app/api/mcp';
    document.body.append(node);

    selectForManualCopy(node);

    expect(node).toHaveFocus();
    expect(window.getSelection()?.toString()).toBe('https://ambt.app/api/mcp');
    node.remove();
  });
});

describe('resolveCopyButtonView', () => {
  const labels = {
    copyLabel: 'Копировать',
    copiedLabel: 'Скопировано',
    copyAriaLabel: 'Копировать токен',
    copiedAriaLabel: 'Токен скопирован',
  };

  it('names the button by the consumer labels', () => {
    expect(resolveCopyButtonView('idle', labels)).toEqual({
      copied: false,
      label: 'Копировать',
      ariaLabel: 'Копировать токен',
      status: '',
    });
    expect(resolveCopyButtonView('copied', labels)).toEqual({
      copied: true,
      label: 'Скопировано',
      ariaLabel: 'Токен скопирован',
      status: 'Токен скопирован',
    });
    // Буфер недоступен — кнопка снова зовёт копировать.
    expect(resolveCopyButtonView('failed', labels).label).toBe('Копировать');
  });

  it('falls back to the visible labels and the English defaults', () => {
    expect(resolveCopyButtonView('idle')).toMatchObject({ label: 'Copy', ariaLabel: 'Copy' });
    expect(resolveCopyButtonView('copied', { copiedLabel: 'Скопировано' })).toMatchObject({
      label: 'Скопировано',
      ariaLabel: 'Скопировано',
      status: 'Скопировано',
    });
  });

  it('keeps «Скопировано» for two seconds', () => {
    expect(COPY_FEEDBACK_MS).toBe(2000);
  });
});
