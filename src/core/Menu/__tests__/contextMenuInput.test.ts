import { describe, expect, it, vi } from 'vitest';
import { acquireContextMenuInputTracker } from '../utils/contextMenuInput';

const pointerDown = (pointerType: string): Event => {
  const event = new Event('pointerdown', { bubbles: true });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  return event;
};

describe('acquireContextMenuInputTracker', () => {
  it('records the pointer type of the last pointerdown', () => {
    const tracker = acquireContextMenuInputTracker(document);
    try {
      expect(tracker.read()).toBeNull();
      document.body.dispatchEvent(pointerDown('touch'));
      expect(tracker.read()).toBe('touch');
      document.body.dispatchEvent(pointerDown('pen'));
      expect(tracker.read()).toBe('pen');
    } finally {
      tracker.release();
    }
  });

  // Клавиша меню и Shift+F10 открывают системное меню с клавиатуры.
  it('records the keyboard for the context menu keys only', () => {
    const tracker = acquireContextMenuInputTracker(document);
    try {
      document.body.dispatchEvent(pointerDown('mouse'));
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', bubbles: true }));
      expect(tracker.read()).toBe('mouse');
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true }),
      );
      expect(tracker.read()).toBe('keyboard');
      document.body.dispatchEvent(pointerDown('mouse'));
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ContextMenu', bubbles: true }),
      );
      expect(tracker.read()).toBe('keyboard');
    } finally {
      tracker.release();
    }
  });

  // Нажатие, погашенное внутри карточки, всё равно видно: слушатель в захвате.
  it('sees a press stopped inside the page', () => {
    const tracker = acquireContextMenuInputTracker(document);
    const card = document.createElement('div');
    card.addEventListener('pointerdown', (event) => event.stopPropagation());
    document.body.append(card);
    try {
      card.dispatchEvent(pointerDown('touch'));
      expect(tracker.read()).toBe('touch');
    } finally {
      tracker.release();
      card.remove();
    }
  });

  // Слушатели одни на документ и живут, пока трекер держит хоть кто-то.
  it('shares one pair of listeners and removes it with the last holder', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const first = acquireContextMenuInputTracker(document);
    const second = acquireContextMenuInputTracker(document);

    expect(add).toHaveBeenCalledTimes(2);
    document.body.dispatchEvent(pointerDown('pen'));
    expect(second.read()).toBe('pen');

    first.release();
    first.release();
    expect(remove).not.toHaveBeenCalled();
    second.release();
    expect(remove).toHaveBeenCalledTimes(2);
  });
});
