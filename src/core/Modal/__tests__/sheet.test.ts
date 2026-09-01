import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import {
  createSheetDrag,
  glideSheetDetent,
  isSheetLayout,
  playSheetExit,
  readSheetCeiling,
  resetSheetTransform,
  SHEET_DETENT_MS,
  SHEET_EXIT_MS,
  type SheetDetent,
  toggleSheetDetent,
} from '../sheet';

const GRAB_ZONE_PX = 42;
const DISMISS_PX = 96;
const SNAP_PX = 64;

const PANEL_TOP = 100;
const COLLAPSED = 300;
const CEILING = 800;

/** jsdom не считает раскладку: рект задаём сами, высота в нём — подвижная. */
const makePanel = (height = COLLAPSED): HTMLElement => {
  const panel = document.createElement('div');
  panel.getBoundingClientRect = () =>
    ({ top: PANEL_TOP, bottom: PANEL_TOP + height, left: 0, right: 300, height }) as DOMRect;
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
    expect(() => glideSheetDetent(null, 0, 0)()).not.toThrow();
  });

  it('gives the panel back to the stylesheet', () => {
    const panel = makePanel();
    playSheetExit(panel);
    panel.style.height = '500px';
    panel.style.maxHeight = 'none';

    resetSheetTransform(panel);

    expect(panel.style.transform).toBe('');
    expect(panel.style.transition).toBe('');
    expect(panel.style.animation).toBe('');
    expect(panel.style.height).toBe('');
    expect(panel.style.maxHeight).toBe('');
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

describe('readSheetCeiling', () => {
  it('takes the ceiling from the stylesheet, not from a number in script', () => {
    const dialog = document.createElement('dialog');
    dialog.style.maxHeight = `${CEILING}px`;
    document.body.append(dialog);

    expect(readSheetCeiling(dialog)).toBe(CEILING);
    expect(readSheetCeiling(null)).toBe(0);
  });

  // Потолка в стилях может не быть вовсе — тогда лист меряется по себе.
  it('falls back to the measured height when nothing is declared', () => {
    const dialog = document.createElement('dialog');
    dialog.getBoundingClientRect = () => ({ height: 640 }) as DOMRect;
    document.body.append(dialog);

    expect(readSheetCeiling(dialog)).toBe(640);
  });
});

describe('glideSheetDetent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('moves the height between two pixel values and hands it back', () => {
    const panel = makePanel();

    glideSheetDetent(panel, COLLAPSED, CEILING);

    expect(panel.style.height).toBe(`${CEILING}px`);
    expect(panel.style.transform).toBe('translateY(0)');
    // Потолок свёрнутого положения снят, иначе переход обрезало бы.
    expect(panel.style.maxHeight).toBe('none');
    expect(panel.style.transition).toContain(`${SHEET_DETENT_MS}ms`);

    vi.advanceTimersByTime(SHEET_DETENT_MS);

    expect(panel.style.height).toBe('');
    expect(panel.style.maxHeight).toBe('');
    expect(panel.style.transition).toBe('');
    // Кадры остаются погашенными: вернуть их значило бы проиграть въезд снизу
    // второй раз. Их снимает `resetSheetTransform` при следующем открытии.
    expect(panel.style.animation).toBe('none');
  });

  // Прямое движение за пальцем не гасим, а вот доводку до положения — да.
  it('puts the sheet in place at once when the system asks for less motion', () => {
    const panel = makePanel();
    const matchMedia = vi.spyOn(window, 'matchMedia');
    matchMedia.mockReturnValue({ matches: true } as MediaQueryList);

    glideSheetDetent(panel, COLLAPSED, CEILING);

    expect(panel.style.transition).toBe('none');
    expect(panel.style.height).toBe(`${CEILING}px`);

    vi.advanceTimersByTime(0);

    expect(panel.style.height).toBe('');
    matchMedia.mockRestore();
  });

  it('drops the pending hand-back when cancelled', () => {
    const panel = makePanel();

    glideSheetDetent(panel, COLLAPSED, CEILING)();
    vi.advanceTimersByTime(SHEET_DETENT_MS);

    expect(panel.style.height).toBe(`${CEILING}px`);
  });
});

describe('toggleSheetDetent', () => {
  const makeDialog = (): HTMLElement => {
    const dialog = document.createElement('dialog');
    dialog.style.maxHeight = `${CEILING}px`;
    document.body.append(dialog);
    return dialog;
  };

  it('opens the sheet to the ceiling and remembers where it came from', () => {
    const panel = makePanel();

    const result = toggleSheetDetent({
      panel,
      dialog: makeDialog(),
      detent: 'collapsed',
      collapsedHeight: 0,
    });

    expect(result.detent).toBe('expanded');
    expect(result.collapsedHeight).toBe(COLLAPSED);
    expect(panel.style.height).toBe(`${CEILING}px`);
  });

  it('returns to the remembered height, not to the ceiling', () => {
    const panel = makePanel(CEILING);

    const result = toggleSheetDetent({
      panel,
      dialog: makeDialog(),
      detent: 'expanded',
      collapsedHeight: COLLAPSED,
    });

    expect(result.detent).toBe('collapsed');
    expect(panel.style.height).toBe(`${COLLAPSED}px`);
  });

  it('survives a missing panel', () => {
    const result = toggleSheetDetent({
      panel: null,
      dialog: null,
      detent: 'collapsed',
      collapsedHeight: 0,
    });

    expect(result.detent).toBe('collapsed');
  });
});

describe('createSheetDrag', () => {
  let panel: HTMLElement;
  let onDismiss: Mock<() => void>;
  let onDetent: Mock<(next: SheetDetent, collapsedHeight: number) => void>;
  let detent: SheetDetent;
  let collapsedMemo: number;
  let detach: () => void;

  const attach = (panelNode: HTMLElement, isSheet = true): (() => void) =>
    createSheetDrag(panelNode, {
      isSheet: () => isSheet,
      detent: () => detent,
      ceiling: () => CEILING,
      collapsed: () => collapsedMemo,
      onDismiss,
      onDetent,
    });

  beforeEach(() => {
    document.body.innerHTML = '';
    detent = 'collapsed';
    collapsedMemo = 0;
    panel = makePanel();
    onDismiss = vi.fn<() => void>();
    onDetent = vi.fn<(next: SheetDetent, collapsedHeight: number) => void>();
    detach = attach(panel);
  });

  afterEach(() => {
    detach();
  });

  // Верхний край листа идёт за пальцем: тянут вверх — лист растёт.
  it('grows the sheet as the pointer goes up', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 20));

    expect(panel.style.height).toBe(`${COLLAPSED + 100}px`);
    expect(panel.style.transform).toBe('translateY(0px)');
  });

  it('stops growing at the ceiling', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 120 - (CEILING - COLLAPSED) - 200));

    expect(panel.style.height).toBe(`${CEILING}px`);
  });

  it('opens the sheet when dragged past the snap threshold', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 120 - SNAP_PX - 1));
    panel.dispatchEvent(pointer('pointerup', 120 - SNAP_PX - 1));

    expect(onDetent).toHaveBeenCalledWith('expanded', COLLAPSED);
    expect(panel.style.height).toBe(`${CEILING}px`);
  });

  it('falls back to the collapsed height below the snap threshold', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 120 - SNAP_PX + 1));
    panel.dispatchEvent(pointer('pointerup', 120 - SNAP_PX + 1));

    expect(onDetent).not.toHaveBeenCalled();
    expect(panel.style.height).toBe(`${COLLAPSED}px`);
  });

  // Из раскрытого вниз — не закрытие, а возврат в свёрнутое: путь наружу
  // проходит через него.
  it('collapses an expanded sheet instead of closing it', () => {
    detach();
    panel = makePanel(CEILING);
    detent = 'expanded';
    collapsedMemo = COLLAPSED;
    detach = attach(panel);

    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 120 + SNAP_PX + 1));
    panel.dispatchEvent(pointer('pointerup', 120 + SNAP_PX + 1));

    expect(onDismiss).not.toHaveBeenCalled();
    expect(onDetent).toHaveBeenCalledWith('collapsed', COLLAPSED);
    expect(panel.style.height).toBe(`${COLLAPSED}px`);
  });

  it('dismisses when dragged below the collapsed sheet', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 120 + DISMISS_PX + 1));
    panel.dispatchEvent(pointer('pointerup', 120 + DISMISS_PX + 1));

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(panel.style.transform).toBe('translateY(110%)');
  });

  // Ниже свёрнутой высоты уезжает уже весь лист, а не сжимается его тело.
  it('slides the whole sheet down past the collapsed height', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 120 + DISMISS_PX - 1));

    expect(panel.style.height).toBe(`${COLLAPSED}px`);
    expect(panel.style.transform).toBe(`translateY(${DISMISS_PX - 1}px)`);
  });

  it('springs back below the dismiss threshold', () => {
    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 120 + DISMISS_PX - 1));
    panel.dispatchEvent(pointer('pointerup', 120 + DISMISS_PX - 1));

    expect(onDismiss).not.toHaveBeenCalled();
    expect(panel.style.transform).toBe('translateY(0)');
    expect(panel.style.height).toBe(`${COLLAPSED}px`);
  });

  // Ниже полосы захвата начинается содержимое: там вертикальное движение — это
  // прокрутка, а не перетаскивание листа.
  it('ignores a press below the grab zone', () => {
    panel.dispatchEvent(pointer('pointerdown', PANEL_TOP + GRAB_ZONE_PX + 1));
    panel.dispatchEvent(pointer('pointermove', 300));

    expect(panel.style.height).toBe('');
    expect(panel.style.transform).toBe('');
  });

  // Протяжка заканчивается кликом по той же ручке: он переключил бы положение
  // второй раз, отменив сделанное жестом.
  it('swallows the click that ends a drag', () => {
    const onClick = vi.fn<() => void>();
    panel.addEventListener('click', onClick);

    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 60));
    panel.dispatchEvent(pointer('pointerup', 60));
    panel.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(onClick).not.toHaveBeenCalled();
  });

  // Активация ручки с клавиатуры идёт без нажатия указателя: признак протяжки
  // не должен дожить до неё и съесть её.
  it('keeps a later keyboard activation of the handle', async () => {
    const onClick = vi.fn<() => void>();
    panel.addEventListener('click', onClick);

    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 60));
    panel.dispatchEvent(pointer('pointerup', 60));
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    panel.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('lets a press without movement through to the handle', () => {
    const onClick = vi.fn<() => void>();
    panel.addEventListener('click', onClick);

    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointerup', 120));
    panel.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('stays quiet while the panel is a centred dialog', () => {
    detach();
    detach = attach(panel, false);

    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 300));

    expect(panel.style.height).toBe('');
  });

  it('lets go of the panel on detach', () => {
    detach();

    panel.dispatchEvent(pointer('pointerdown', 120));
    panel.dispatchEvent(pointer('pointermove', 300));

    expect(panel.style.height).toBe('');
  });
});
