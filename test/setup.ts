import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

/**
 * jsdom не реализует `matchMedia`, а на неё опирается разрешение режима
 * `system` (ADR-026, решение 5). Заглушка отвечает «светло» и умеет
 * подписываться: тесты, которым нужна смена системной темы, подменяют её своей.
 */
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

/**
 * jsdom не реализует `<dialog>`: `showModal` и `close` там просто отсутствуют, и
 * любой рендер модалки падает с TypeError. Полифилл минимальный — открывает и
 * закрывает, отдавая `close`-событие, — потому что ловушку фокуса, инертность
 * фона и верхний слой проверяет не он, а браузер. Тот же полифилл стоит в
 * трекере: разъезжаться двум подменам одного пробела в jsdom незачем.
 */
const dialogPrototype = globalThis.HTMLDialogElement?.prototype;
if (dialogPrototype && typeof dialogPrototype.showModal !== 'function') {
  dialogPrototype.showModal = function showModal(this: HTMLDialogElement): void {
    this.open = true;
  };
  dialogPrototype.close = function close(this: HTMLDialogElement): void {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

afterEach(() => {
  cleanup();
});
