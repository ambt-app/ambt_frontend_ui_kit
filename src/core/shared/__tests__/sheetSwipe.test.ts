import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { actionSheetClassNames } from '../../ActionSheet/classNames';
import { SHEET_DETENT_MS, type SheetDetent } from '../../Modal/sheet';
import { SHEET_COLLAPSED_CEILING, sheetClassNames } from '../sheet';
import {
  controlSheet,
  resolveSheetDetentClassName,
  resolveSheetDrag,
  resolveSheetHandleView,
  resolveSheetRelease,
  SHEET_DISMISS_PX,
  SHEET_FLICK_SPEED,
  SHEET_SNAP_PX,
  SHEET_TAP_SLOP_PX,
  type SheetControl,
} from '../sheetSwipe';

describe('resolveSheetDetentClassName', () => {
  it('names the detent on the surface', () => {
    expect(resolveSheetDetentClassName('collapsed')).toBe(sheetClassNames.surfaceCollapsed);
    expect(resolveSheetDetentClassName('expanded')).toBe(sheetClassNames.surfaceExpanded);
  });
});

describe('resolveSheetHandleView', () => {
  const labels = { expandLabel: 'Развернуть', collapseLabel: 'Свернуть' };

  // Ручка — кнопка: раскладку даёт `ActionSheet`, сброс кнопки — слой листа.
  it('draws the handle of the action sheet as a button', () => {
    const view = resolveSheetHandleView({ detent: 'collapsed', ...labels });

    expect(view.className.split(' ')).toEqual([
      actionSheetClassNames.grabber,
      sheetClassNames.grabber,
    ]);
    expect(view.handleClassName).toBe(actionSheetClassNames.handle);
  });

  // Подпись — то, что сделает нажатие; положение — `aria-expanded`.
  it('names what a press does and tells the detent', () => {
    expect(resolveSheetHandleView({ detent: 'collapsed', ...labels })).toMatchObject({
      expanded: false,
      label: 'Развернуть',
    });
    expect(resolveSheetHandleView({ detent: 'expanded', ...labels })).toMatchObject({
      expanded: true,
      label: 'Свернуть',
    });
  });
});

describe('resolveSheetDrag', () => {
  const sheet = { startHeight: 300, collapsed: 300, ceiling: 700 };

  // Вниз от свёрнутого — лист уезжает целиком, высота та же.
  it('slides a collapsed sheet down as a whole', () => {
    expect(resolveSheetDrag({ ...sheet, delta: 40 })).toEqual({ height: 300, shift: 40 });
  });

  // Вверх — растёт до потолка, не выше.
  it('grows the sheet upwards up to the ceiling', () => {
    expect(resolveSheetDrag({ ...sheet, delta: -100 })).toEqual({ height: 400, shift: 0 });
    expect(resolveSheetDrag({ ...sheet, delta: -900 })).toEqual({ height: 700, shift: 0 });
  });

  // Раскрытый сначала сжимается до свёрнутого, дальше уезжает.
  it('shrinks an expanded sheet to the collapsed height before it slides', () => {
    const expanded = { startHeight: 700, collapsed: 300, ceiling: 700 };

    expect(resolveSheetDrag({ ...expanded, delta: 100 })).toEqual({ height: 600, shift: 0 });
    expect(resolveSheetDrag({ ...expanded, delta: 450 })).toEqual({ height: 300, shift: 50 });
  });
});

describe('resolveSheetRelease', () => {
  const base = { collapsed: 300, ceiling: 700, velocity: 0 };

  it('dismisses a sheet dragged far enough below its collapsed height', () => {
    expect(
      resolveSheetRelease({
        ...base,
        detent: 'collapsed',
        height: 300,
        shift: SHEET_DISMISS_PX + 1,
      }),
    ).toBe('dismiss');
    expect(
      resolveSheetRelease({ ...base, detent: 'collapsed', height: 300, shift: SHEET_DISMISS_PX }),
    ).toBe('stay');
  });

  // Короткий быстрый взмах решает, как длинная протяжка.
  it('dismisses a collapsed sheet on a flick down', () => {
    expect(
      resolveSheetRelease({
        ...base,
        detent: 'collapsed',
        height: 300,
        shift: 20,
        velocity: SHEET_FLICK_SPEED + 0.1,
      }),
    ).toBe('dismiss');
  });

  // Раскрытый лист взмахом вниз только сворачивается — даже проскочив свёрнутую
  // высоту: закрыть одним взмахом можно лист, свёрнутый в начале жеста.
  it('collapses an expanded sheet on a flick down', () => {
    for (const shift of [0, 64, SHEET_DISMISS_PX]) {
      expect(
        resolveSheetRelease({
          ...base,
          detent: 'expanded',
          height: shift === 0 ? 660 : 300,
          shift,
          velocity: SHEET_FLICK_SPEED + 0.1,
        }),
      ).toBe('collapsed');
    }
  });

  it('expands a collapsed sheet on a flick up', () => {
    expect(
      resolveSheetRelease({
        ...base,
        detent: 'collapsed',
        height: 320,
        shift: 0,
        velocity: -(SHEET_FLICK_SPEED + 0.1),
      }),
    ).toBe('expanded');
  });

  it('snaps to the other detent past the snap distance, otherwise stays', () => {
    expect(
      resolveSheetRelease({
        ...base,
        detent: 'collapsed',
        height: 300 + SHEET_SNAP_PX + 1,
        shift: 0,
      }),
    ).toBe('expanded');
    expect(
      resolveSheetRelease({ ...base, detent: 'collapsed', height: 300 + SHEET_SNAP_PX, shift: 0 }),
    ).toBe('stay');
    expect(
      resolveSheetRelease({
        ...base,
        detent: 'expanded',
        height: 700 - SHEET_SNAP_PX - 1,
        shift: 0,
      }),
    ).toBe('collapsed');
    expect(
      resolveSheetRelease({ ...base, detent: 'expanded', height: 700 - SHEET_SNAP_PX, shift: 0 }),
    ).toBe('stay');
  });
});

describe('controlSheet', () => {
  /** Высота поверхности, которую «видит» раскладка: по классу положения. */
  const COLLAPSED_PX = 300;
  /** Потолок: 92% слоя высотой 800. */
  const EXPANDED_PX = 736;

  let layer: HTMLElement;
  let surface: HTMLElement;
  let grabber: HTMLButtonElement;
  let title: HTMLElement;
  let content: HTMLElement;
  let detent: SheetDetent;
  let onDetent: Mock<(next: SheetDetent) => void>;
  let onDismiss: Mock<() => void>;
  let control: SheetControl;
  let time: number;

  /** Адаптер: состояние положения рисуется классом поверхности. */
  const applyDetent = (next: SheetDetent): void => {
    detent = next;
    surface.classList.toggle(sheetClassNames.surfaceExpanded, next === 'expanded');
    surface.classList.toggle(sheetClassNames.surfaceCollapsed, next === 'collapsed');
  };

  const pointer = (type: string, target: Element, clientY: number): void => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    target.dispatchEvent(event);
  };

  /** Щелчок указателем: у него, в отличие от клавиатурного, есть счётчик нажатий. */
  const tap = (target: Element): void => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
  };

  /** Протяжка: нажатие, движение шагами по 10 мс, отпускание. */
  const drag = (target: Element, from: number, to: number, steps = 4): void => {
    pointer('pointerdown', target, from);
    for (let step = 1; step <= steps; step += 1) {
      time += 10;
      pointer('pointermove', target, from + ((to - from) * step) / steps);
    }
    // Палец постоял перед отпусканием — броска нет.
    time += 200;
    pointer('pointerup', target, to);
  };

  beforeEach(() => {
    time = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => time);
    layer = document.createElement('div');
    layer.className = sheetClassNames.layer;
    Object.defineProperty(layer, 'clientHeight', { configurable: true, value: 800 });
    surface = document.createElement('div');
    surface.className = `${sheetClassNames.surface} ${sheetClassNames.surfaceCollapsed}`;
    surface.getBoundingClientRect = () => {
      const inline = Number.parseFloat(surface.style.height);
      const height = Number.isFinite(inline)
        ? inline
        : surface.classList.contains(sheetClassNames.surfaceExpanded)
          ? EXPANDED_PX
          : COLLAPSED_PX;
      return { top: 800 - height, bottom: 800, height, left: 0, right: 375 } as DOMRect;
    };
    const sheet = document.createElement('div');
    sheet.className = actionSheetClassNames.root;
    grabber = document.createElement('button');
    grabber.className = `${actionSheetClassNames.grabber} ${sheetClassNames.grabber}`;
    title = document.createElement('p');
    title.className = actionSheetClassNames.title;
    content = document.createElement('div');
    sheet.append(grabber, title, content);
    surface.append(sheet);
    layer.append(surface);
    document.body.append(layer);
    detent = 'collapsed';
    onDetent = vi.fn((next: SheetDetent) => applyDetent(next));
    onDismiss = vi.fn();
    control = controlSheet(layer, { detent: () => detent, onDetent, onDismiss });
  });

  afterEach(() => {
    control.release();
    layer.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('does nothing without a layer or a surface', () => {
    expect(() => controlSheet(null, { detent: () => detent, onDetent, onDismiss })).not.toThrow();
    const empty = document.createElement('div');
    const none = controlSheet(empty, { detent: () => detent, onDetent, onDismiss });
    expect(() => {
      none.toggle();
      none.settle();
      none.release();
    }).not.toThrow();
  });

  // L3-24g: нажатие на ручку переключает положение — туда и обратно.
  it('toggles the detent on a press on the handle', () => {
    tap(grabber);
    expect(onDetent).toHaveBeenLastCalledWith('expanded');

    tap(grabber);
    expect(onDetent).toHaveBeenLastCalledWith('collapsed');
  });

  // Клик с клавиатуры (Enter, пробел) — тоже нажатие.
  it('toggles the detent on a keyboard click', () => {
    grabber.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));

    expect(onDetent).toHaveBeenCalledWith('expanded');
  });

  // Нажатие на заголовок положение не меняет: кнопка — только ручка.
  it('leaves the detent alone on a press on the title', () => {
    title.click();

    expect(onDetent).not.toHaveBeenCalled();
  });

  // После коммита положения лист доезжает от прежней высоты до новой.
  it('glides from the old height to the new one once the adapter commits', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    grabber.click();

    control.settle();

    expect(surface.style.height).toBe(`${EXPANDED_PX}px`);
    expect(surface.style.transition).toContain(`${SHEET_DETENT_MS}ms`);
    vi.advanceTimersByTime(SHEET_DETENT_MS);
    expect(surface.style.height).toBe('');
    expect(surface.style.transition).toBe('');
    expect(surface.style.transform).toBe('');
  });

  it('settles at once when the system asks for less motion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) => ({ matches: query.includes('reduce') }) as MediaQueryList,
    );
    grabber.click();

    control.settle();

    expect(surface.style.height).toBe('');
    expect(surface.style.transition).toBe('');
  });

  // L3-15: протяжка вниз за ручку закрывает свёрнутый лист — как щелчок мимо.
  it('dismisses a collapsed sheet dragged down past the threshold', () => {
    drag(grabber, 100, 100 + SHEET_DISMISS_PX + 20);

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDetent).not.toHaveBeenCalled();
  });

  // Зона жеста — ручка и заголовок.
  it('takes the drag from the title too', () => {
    drag(title, 100, 100 + SHEET_DISMISS_PX + 20);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  // Ниже — содержимое, оно прокручивается: жест там не наш.
  it('leaves a drag on the content to the scroll', () => {
    drag(content, 100, 400);

    expect(onDismiss).not.toHaveBeenCalled();
    expect(surface.style.transform).toBe('');
  });

  // Короткий быстрый взмах тоже закрывает.
  it('dismisses on a flick down', () => {
    pointer('pointerdown', grabber, 100);
    time += 10;
    pointer('pointermove', grabber, 115);
    time += 10;
    pointer('pointermove', grabber, 130);
    pointer('pointerup', grabber, 130);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('follows the finger and returns the sheet when the drag falls short', () => {
    pointer('pointerdown', grabber, 100);
    time += 10;
    pointer('pointermove', grabber, 140);
    expect(surface.style.transform).toBe('translateY(40px)');

    time += 200;
    pointer('pointerup', grabber, 140);

    expect(onDismiss).not.toHaveBeenCalled();
    expect(onDetent).not.toHaveBeenCalled();
  });

  // Дрожь пальца — нажатие, а не протяжка: лист стоит, щелчок переключает.
  it('treats a jitter under the slop as a press', () => {
    pointer('pointerdown', grabber, 100);
    pointer('pointermove', grabber, 100 + SHEET_TAP_SLOP_PX - 1);
    pointer('pointerup', grabber, 100 + SHEET_TAP_SLOP_PX - 1);
    grabber.click();

    expect(surface.style.transform).toBe('');
    expect(onDetent).toHaveBeenCalledWith('expanded');
  });

  // Щелчок, который браузер шлёт за протяжкой, переключил бы лист второй раз.
  it('swallows the click that follows a drag', () => {
    drag(grabber, 100, 140);
    tap(grabber);

    expect(onDetent).not.toHaveBeenCalled();

    // Следующее нажатие — уже нажатие.
    pointer('pointerdown', grabber, 100);
    pointer('pointerup', grabber, 100);
    tap(grabber);
    expect(onDetent).toHaveBeenCalledWith('expanded');
  });

  it('expands a collapsed sheet dragged up past the snap distance', () => {
    drag(grabber, 500, 500 - SHEET_SNAP_PX - 20);

    expect(onDetent).toHaveBeenCalledWith('expanded');
  });

  it('collapses an expanded sheet dragged down past the snap distance', () => {
    tap(grabber);
    control.settle();
    onDetent.mockClear();

    drag(grabber, 100, 100 + SHEET_SNAP_PX + 20);

    expect(onDetent).toHaveBeenCalledWith('collapsed');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  // Раскрытый лист, свёрнутую высоту которого ядро не видело, сжимается не
  // ниже потолка свёрнутого — и только дальше уезжает.
  it('shrinks an expanded sheet it never saw collapsed to the collapsed ceiling', () => {
    applyDetent('expanded');
    control.release();
    control = controlSheet(layer, { detent: () => detent, onDetent, onDismiss });

    pointer('pointerdown', grabber, 100);
    time += 10;
    pointer('pointermove', grabber, 100 + EXPANDED_PX - 400 + 30);

    expect(surface.style.height).toBe('400px');
    expect(surface.style.transform).toBe('translateY(30px)');
  });

  // Раскрытый протяжкой лист сворачивается протяжкой обратно: свёрнутая высота —
  // та, с которой тянули, а не высота отпускания.
  it('collapses a sheet expanded by a drag back by a drag', () => {
    drag(grabber, 500, 100);
    expect(onDetent).toHaveBeenLastCalledWith('expanded');
    control.settle();

    pointer('pointerdown', grabber, 100);
    time += 10;
    pointer('pointermove', grabber, 100 + SHEET_SNAP_PX + 1);
    expect(surface.style.height).toBe(`${EXPANDED_PX - SHEET_SNAP_PX - 1}px`);
    expect(surface.style.transform).toBe('translateY(0px)');
    time += 200;
    pointer('pointerup', grabber, 100 + SHEET_SNAP_PX + 1);

    expect(onDetent).toHaveBeenLastCalledWith('collapsed');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  // Захват — на нажатии и на самой ручке: взмах вверх уводит палец на
  // затемнение раньше порога протяжки, а цель щелчка должна остаться ручкой.
  it('captures the pointer on the handle as soon as it is pressed', () => {
    const capture = vi.fn();
    grabber.setPointerCapture = capture;

    pointer('pointerdown', grabber, 100);

    expect(capture).toHaveBeenCalledWith(1);
  });

  // Отпускание, до листа не дошедшее, жест не клинит.
  it('recovers from a release that never reached the sheet', () => {
    pointer('pointerdown', grabber, 100);
    pointer('pointerup', document.body, 100);

    drag(grabber, 100, 100 + SHEET_DISMISS_PX + 20);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  // Клавиатура выехала — свёрнутый лист раскрывается, и только на появлении.
  it('expands a collapsed sheet once the on-screen keyboard shows up', () => {
    control.release();
    const viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0 });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    try {
      control = controlSheet(layer, { detent: () => detent, onDetent, onDismiss });
      expect(onDetent).not.toHaveBeenCalled();

      viewport.height = 500;
      viewport.dispatchEvent(new Event('resize'));
      expect(onDetent).toHaveBeenCalledWith('expanded');

      // Свёрнут руками при открытой клавиатуре — обратно не раскрывается.
      applyDetent('collapsed');
      onDetent.mockClear();
      viewport.dispatchEvent(new Event('resize'));
      expect(onDetent).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined });
    }
  });

  it('stops listening and wipes its traces once released', () => {
    pointer('pointerdown', grabber, 100);
    time += 10;
    pointer('pointermove', grabber, 140);

    control.release();
    grabber.click();

    expect(surface.style.transform).toBe('');
    expect(surface.style.height).toBe('');
    expect(onDetent).not.toHaveBeenCalled();
  });

  describe('height hold', () => {
    let observers: ResizeObserverCallback[];

    beforeEach(() => {
      control.release();
      observers = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            observers.push(callback);
          }
          observe() {}
          disconnect() {}
        },
      );
      vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        callback(0);
        return 1;
      });
      control = controlSheet(layer, { detent: () => detent, onDetent, onDismiss, hold: true });
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    const resize = (height: number): void => {
      const entry = { borderBoxSize: [{ blockSize: height }] } as unknown as ResizeObserverEntry;
      for (const callback of observers) {
        callback([entry], {} as ResizeObserver);
      }
    };

    // Свёрнутый держит достигнутую высоту не выше своего потолка.
    it('holds the collapsed sheet under the collapsed ceiling', () => {
      resize(347);

      expect(surface.style.minHeight).toBe(`min(347px, ${SHEET_COLLAPSED_CEILING})`);
    });

    // Раскрытый лист высок потолком, а не содержимым: храповик эту высоту не
    // ловит, иначе свёрнутый вернулся бы к ней.
    it('ignores the height of the expanded sheet', () => {
      resize(300);
      tap(grabber);
      control.settle();
      resize(EXPANDED_PX);

      expect(surface.style.minHeight).toBe(`min(300px, ${SHEET_COLLAPSED_CEILING})`);
    });
  });
});
