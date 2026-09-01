import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import {
  createSheetDrag,
  isSheetLayout,
  playSheetExit,
  resetSheetTransform,
  SHEET_EXIT_MS,
} from '../sheet';

const GRAB_ZONE_PX = 42;
const DISMISS_PX = 96;

const makePanel = (): HTMLElement => {
  const panel = document.createElement('div');
  // jsdom не считает раскладку: рект нужен, чтобы жест знал верх панели.
  panel.getBoundingClientRect = () => ({ top: 100, bottom: 600, left: 0, right: 300 }) as DOMRect;
  document.body.append(panel);
  return panel;
};

const pointer = (type: string, clientY: number): Event => {
  const event = new MouseEvent(type, { bubbles: true, clientY, button: 0 });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  return event;
};

describe('playSheetExit', () => {
  it('sends the panel down and kills the entrance animation', () => {
    const panel = makePanel();

    playSheetExit(panel);

    expect(panel.style.transform).toBe('translateY(110%)');
    expect(panel.style.animation).toBe('none');
    expect(panel.style.transition).toContain(`${SHEET_EXIT_MS}ms`);
  });

  it('survives a missing panel', () => {
    expect(() => playSheetExit(null)).not.toThrow();
    expect(() => resetSheetTransform(null)).not.toThrow();
  });

  it('gives the panel back to the stylesheet', () => {
    const panel = makePanel();
    playSheetExit(panel);

    resetSheetTransform(panel);

    expect(panel.style.transform).toBe('');
    expect(panel.style.transition).toBe('');
    expect(panel.style.animation).toBe('');
  });
});

describe('isSheetLayout', () => {
  it('reads the layout from the grabber, not from a breakpoint in script', () => {
    const grabber = document.createElement('div');
    document.body.append(grabber);
    expect(isSheetLayout(grabber)).toBe(true);

    grabber.style.display = 'none';
    expect(isSheetLayout(grabber)).toBe(false);
    expect(isSheetLayout(null)).toBe(false);
  });
});

describe('createSheetDrag', () => {
  let panel: HTMLElement;
  let onDismiss: Mock<() => void>;
  let detach: () => void;

  beforeEach(() => {
    document.body.innerHTML = '';
    panel = makePanel();
    onDismiss = vi.fn<() => void>();
    detach = createSheetDrag(panel, { isSheet: () => true, onDismiss });
  });

  it('drags from the top strip and follows the pointer', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 160));

    expect(panel.style.transform).toBe('translateY(40px)');
  });

  // Ниже полосы захвата начинается содержимое: там вертикальное движение — это
  // прокрутка, а не перетаскивание листа.
  it('ignores a press below the grab zone', () => {
    panel.dispatchEvent(pointer('pointerdown', 100 + GRAB_ZONE_PX + 1));
    panel.dispatchEvent(pointer('pointermove', 300));

    expect(panel.style.transform).toBe('');
  });

  it('dismisses past the threshold', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 120 + DISMISS_PX + 1));
    panel.dispatchEvent(pointer('pointerup', 120 + DISMISS_PX + 1));

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(panel.style.transform).toBe('translateY(110%)');
  });

  it('springs back below the threshold', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 120 + DISMISS_PX - 1));
    panel.dispatchEvent(pointer('pointerup', 120 + DISMISS_PX - 1));

    expect(onDismiss).not.toHaveBeenCalled();
    expect(panel.style.transform).toBe('translateY(0)');
  });

  // Лист не тянется вверх за свой край: движение туда гасится в шесть раз.
  it('damps an upward drag', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 90));

    expect(panel.style.transform).toBe('translateY(-5px)');
  });

  it('stays quiet while the panel is a centred dialog', () => {
    detach();
    detach = createSheetDrag(panel, { isSheet: () => false, onDismiss });

    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 300));

    expect(panel.style.transform).toBe('');
  });

  it('lets go of the panel on detach', () => {
    detach();

    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 300));

    expect(panel.style.transform).toBe('');
  });
});
