import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MENU_SHEET_MEDIA_QUERY } from '../../Menu/logic';
import {
  holdSheetHeight,
  resolveSheetKeyboardInset,
  resolveSheetMinHeight,
  resolveSheetPresentation,
  resolveSheetTitle,
  resolveSheetTopInset,
  SHEET_CEILING,
  SHEET_MEDIA_QUERY,
  sheetClassNames,
  trackSheetKeyboardInset,
} from '../sheet';

/** Высота окна в замерах ниже: телефон в портретной ориентации. */
const INNER_HEIGHT = 800;

/**
 * Подмена `visualViewport`: jsdom его не реализует, а ядро слушает именно его
 * события. Высоту и сдвиг тест двигает руками — как клавиатура и браузер.
 */
class FakeVisualViewport extends EventTarget {
  height: number;
  offsetTop = 0;

  constructor(height: number) {
    super();
    this.height = height;
  }

  /** Клавиатура выехала или уехала: область сменила высоту, браузер сообщил. */
  move(height: number, offsetTop = 0, type: 'resize' | 'scroll' = 'resize'): void {
    this.height = height;
    this.offsetTop = offsetTop;
    this.dispatchEvent(new Event(type));
  }
}

/**
 * Слой листа в окне с заданным `visualViewport`. Узел настоящий — стиль у него
 * свой, — а окно подменено на уровне `ownerDocument`: глобальный `window` jsdom
 * трогать незачем, ядро берёт окно от слоя.
 */
const makeLayer = (visualViewport?: FakeVisualViewport): HTMLElement => {
  const layer = document.createElement('div');
  Object.defineProperty(layer, 'ownerDocument', {
    configurable: true,
    value: { defaultView: { innerHeight: INNER_HEIGHT, visualViewport } },
  });
  return layer;
};

describe('SHEET_MEDIA_QUERY', () => {
  // Прототип :1911: граница листа та же, что у каркаса и модалки кита.
  it('is the narrow-screen boundary of the prototype', () => {
    expect(SHEET_MEDIA_QUERY).toBe('(max-width: 767px)');
  });

  // Имя меню осталось ради потребителей ядра — значение у ролей одно (ADR-058):
  // разъедься они, меню и `Select` переключались бы на разной ширине.
  it('is the very boundary the menu switches at', () => {
    expect(MENU_SHEET_MEDIA_QUERY).toBe(SHEET_MEDIA_QUERY);
  });
});

describe('resolveSheetPresentation', () => {
  it('follows the window width on auto', () => {
    expect(resolveSheetPresentation('auto', true)).toBe('sheet');
    expect(resolveSheetPresentation('auto', false)).toBe('panel');
  });

  // Заданный вид побеждает ширину окна в обе стороны: витрина, тест или своя
  // граница мобилы у приложения.
  it('lets an explicit presentation win over the window width', () => {
    expect(resolveSheetPresentation('panel', true)).toBe('panel');
    expect(resolveSheetPresentation('panel', false)).toBe('panel');
    expect(resolveSheetPresentation('sheet', true)).toBe('sheet');
    expect(resolveSheetPresentation('sheet', false)).toBe('sheet');
  });
});

describe('resolveSheetKeyboardInset', () => {
  // Старые браузеры и jsdom: клавиатура ужимает само окно, поднимать нечего.
  it('lifts nothing without a visual viewport', () => {
    expect(resolveSheetKeyboardInset(INNER_HEIGHT, null)).toBe(0);
    expect(resolveSheetKeyboardInset(INNER_HEIGHT, undefined)).toBe(0);
  });

  it('lifts nothing while the visual viewport fills the window', () => {
    expect(resolveSheetKeyboardInset(INNER_HEIGHT, { height: INNER_HEIGHT, offsetTop: 0 })).toBe(0);
  });

  // Клавиатура iOS ужимает только visual viewport: перекрыта полоса под ним.
  it('measures the band the keyboard covers', () => {
    expect(resolveSheetKeyboardInset(INNER_HEIGHT, { height: 500, offsetTop: 0 })).toBe(300);
  });

  // Браузер сдвинул видимую область к полю ввода: нижняя кромка — высота плюс
  // сдвиг, а не одна высота. Без сдвига лист встал бы выше клавиатуры на него.
  it('counts the offset of a scrolled visual viewport', () => {
    expect(resolveSheetKeyboardInset(INNER_HEIGHT, { height: 500, offsetTop: 120 })).toBe(180);
  });

  // Меньше пикселя — шум округления при масштабе страницы, а не клавиатура.
  it('treats sub-pixel noise as no keyboard', () => {
    expect(resolveSheetKeyboardInset(INNER_HEIGHT, { height: 799.4, offsetTop: 0 })).toBe(0);
    expect(resolveSheetKeyboardInset(INNER_HEIGHT, { height: 499.6, offsetTop: 0.2 })).toBe(300);
  });

  // Видимая область ниже окна (резиновая прокрутка iOS) — не клавиатура.
  it('never lifts by a negative band', () => {
    expect(resolveSheetKeyboardInset(INNER_HEIGHT, { height: INNER_HEIGHT, offsetTop: 40 })).toBe(
      0,
    );
  });
});

// Верх видимой области, сдвинутой вниз (iOS панорамирует к полю ввода): без
// верхнего поля потолок 92% считался бы от всего окна, и заголовок длинного
// листа уезжал бы за верхний край экрана (ADR-058, ревью ambt#145).
describe('resolveSheetTopInset', () => {
  it('is zero without a viewport or without a shift', () => {
    expect(resolveSheetTopInset(null)).toBe(0);
    expect(resolveSheetTopInset(undefined)).toBe(0);
    expect(resolveSheetTopInset({ offsetTop: 0 })).toBe(0);
  });

  it('takes the shift of the visual viewport', () => {
    expect(resolveSheetTopInset({ offsetTop: 120 })).toBe(120);
  });

  it('ignores sub-pixel noise of the zoom', () => {
    expect(resolveSheetTopInset({ offsetTop: 0.6 })).toBe(0);
  });
});

describe('trackSheetKeyboardInset', () => {
  it('does nothing without a layer', () => {
    expect(() => trackSheetKeyboardInset(null)()).not.toThrow();
  });

  it('does nothing without a visual viewport', () => {
    const layer = makeLayer();

    const stop = trackSheetKeyboardInset(layer);

    expect(layer.style.paddingBottom).toBe('');
    stop();
    expect(layer.style.paddingBottom).toBe('');
  });

  // Лист открыли, когда клавиатура уже стояла (строка поиска в фокусе).
  it('lifts the layer above the keyboard at once', () => {
    const viewport = new FakeVisualViewport(500);
    const layer = makeLayer(viewport);

    trackSheetKeyboardInset(layer);

    expect(layer.style.paddingBottom).toBe('300px');
  });

  it('follows the keyboard on resize and on scroll of the visual viewport', () => {
    const viewport = new FakeVisualViewport(INNER_HEIGHT);
    const layer = makeLayer(viewport);
    trackSheetKeyboardInset(layer);
    expect(layer.style.paddingBottom).toBe('');

    viewport.move(500);
    expect(layer.style.paddingBottom).toBe('300px');

    viewport.move(500, 100, 'scroll');
    expect(layer.style.paddingBottom).toBe('200px');
    // Видимая область сдвинута вниз на 100: полоса над ней — верхнее поле слоя,
    // и содержимое слоя ровно видимая область (100 + 500 + 200 = 800).
    expect(layer.style.paddingTop).toBe('100px');

    // Клавиатура уехала: поля снимаются, а не остаются нулём инлайном.
    viewport.move(INNER_HEIGHT);
    expect(layer.style.paddingBottom).toBe('');
    expect(layer.style.paddingTop).toBe('');
  });

  it('clears the lift and stops listening once unsubscribed', () => {
    const viewport = new FakeVisualViewport(500);
    const layer = makeLayer(viewport);
    const stop = trackSheetKeyboardInset(layer);

    viewport.move(500, 60, 'scroll');
    stop();
    expect(layer.style.paddingBottom).toBe('');
    expect(layer.style.paddingTop).toBe('');

    viewport.move(400);
    viewport.move(400, 50, 'scroll');
    expect(layer.style.paddingBottom).toBe('');
  });
});

describe('resolveSheetMinHeight', () => {
  // Без `min()` удержание пробило бы потолок: в CSS `min-height` сильнее
  // `max-height`, и высота, снятая до клавиатуры, увела бы верх листа за край.
  it('holds the reached height, never above the ceiling', () => {
    expect(SHEET_CEILING).toBe('92%');
    expect(resolveSheetMinHeight(347)).toBe('min(347px, 92%)');
    expect(resolveSheetMinHeight(347.5)).toBe('min(347.5px, 92%)');
  });

  it('holds nothing before the first measure', () => {
    expect(resolveSheetMinHeight(0)).toBe('');
  });
});

describe('holdSheetHeight', () => {
  /** Колбэки живых наблюдателей и узлы, за которыми они следят. */
  let observers: { callback: ResizeObserverCallback; targets: Element[] }[];
  /** Кадры, ещё не отработавшие: тест прогоняет их сам. */
  let frames: FrameRequestCallback[];

  beforeEach(() => {
    observers = [];
    frames = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        readonly entry: { callback: ResizeObserverCallback; targets: Element[] };
        constructor(callback: ResizeObserverCallback) {
          this.entry = { callback, targets: [] };
          observers.push(this.entry);
        }
        observe(target: Element) {
          this.entry.targets.push(target);
        }
        disconnect() {
          this.entry.targets = [];
        }
      },
    );
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      frames[id - 1] = () => undefined;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Слой листа: затемнение и поверхность — прямые дети, как у ролей. */
  const makeSheet = (): { layer: HTMLElement; surface: HTMLElement } => {
    const layer = document.createElement('div');
    layer.className = sheetClassNames.layer;
    const backdrop = document.createElement('div');
    backdrop.className = sheetClassNames.backdrop;
    const surface = document.createElement('div');
    surface.className = `${sheetClassNames.surface} ${sheetClassNames.surfacePinned}`;
    layer.append(backdrop, surface);
    return { layer, surface };
  };

  /**
   * Наблюдатель сообщил новую высоту поверхности. Рамочная коробка и коробка
   * содержимого расходятся на поля и рамку листа (14 снизу, 1 сверху).
   */
  const resize = (surface: HTMLElement, height: number): void => {
    const entry = {
      target: surface,
      borderBoxSize: [{ blockSize: height, inlineSize: 375 }],
      contentRect: { height: height - 15 },
    } as unknown as ResizeObserverEntry;
    for (const observer of observers) {
      if (observer.targets.includes(surface)) {
        observer.callback([entry], {} as ResizeObserver);
      }
    }
  };

  const runFrames = (): void => {
    for (const frame of frames.splice(0)) {
      frame(0);
    }
  };

  it('does nothing without a layer or without a surface in it', () => {
    expect(() => holdSheetHeight(null)()).not.toThrow();
    const layer = document.createElement('div');
    expect(() => holdSheetHeight(layer)()).not.toThrow();
    expect(observers).toHaveLength(0);
  });

  // jsdom и старые браузеры: лист ведёт себя по содержимому, как раньше.
  it('does nothing without ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { layer, surface } = makeSheet();

    holdSheetHeight(layer)();

    expect(surface.style.minHeight).toBe('');
  });

  // Наблюдается поверхность — у неё потолок и фон, а не слой во весь экран.
  it('watches the surface of the sheet', () => {
    const { layer, surface } = makeSheet();

    holdSheetHeight(layer);

    expect(observers.map((observer) => observer.targets)).toEqual([[surface]]);
  });

  // «Доска»: 347 → 179 px, пока набирается запрос. Лист держит 347, и строка
  // поиска не едет вниз; пустая выдача — в листе той же высоты.
  it('keeps the height it reached while the content shrinks', () => {
    const { layer, surface } = makeSheet();
    holdSheetHeight(layer);

    resize(surface, 347);
    runFrames();
    expect(surface.style.minHeight).toBe('min(347px, 92%)');

    resize(surface, 179);
    runFrames();
    expect(surface.style.minHeight).toBe('min(347px, 92%)');
  });

  // Выдача, стёртая обратно или пришедшая с сервера после загрузки, растит
  // лист: удержание поднимается вслед, а следующее сужение его не трогает.
  it('grows with the content: loading, results, then a narrower query', () => {
    const { layer, surface } = makeSheet();
    holdSheetHeight(layer);

    resize(surface, 120);
    runFrames();
    expect(surface.style.minHeight).toBe('min(120px, 92%)');

    resize(surface, 347);
    runFrames();
    expect(surface.style.minHeight).toBe('min(347px, 92%)');

    resize(surface, 179);
    runFrames();
    expect(surface.style.minHeight).toBe('min(347px, 92%)');
  });

  // Поля и рамка листа входят в `min-height` (`border-box`): по `contentRect`
  // лист недобирал бы их и проседал на 15px.
  it('measures the border box, not the content box', () => {
    const { layer, surface } = makeSheet();
    holdSheetHeight(layer);

    resize(surface, 347);
    runFrames();

    expect(surface.style.minHeight).toBe('min(347px, 92%)');
  });

  // Инлайн-стиль поверхности переписали со стороны: удержание возвращается в
  // следующем кадре после замера, а не когда выдача перерастёт прежний пик.
  it('restores the hold once something wipes it from the surface', () => {
    const { layer, surface } = makeSheet();
    holdSheetHeight(layer);
    resize(surface, 347);
    runFrames();

    surface.style.minHeight = '';
    resize(surface, 179);
    runFrames();

    expect(surface.style.minHeight).toBe('min(347px, 92%)');
  });

  // Safari до 15.4 `borderBoxSize` не отдаёт: та же коробка — `offsetHeight`.
  it('falls back to offsetHeight without borderBoxSize', () => {
    const { layer, surface } = makeSheet();
    Object.defineProperty(surface, 'offsetHeight', { configurable: true, value: 300 });
    holdSheetHeight(layer);

    for (const observer of observers) {
      observer.callback(
        [{ target: surface, contentRect: { height: 285 } } as unknown as ResizeObserverEntry],
        {} as ResizeObserver,
      );
    }
    runFrames();

    expect(surface.style.minHeight).toBe('min(300px, 92%)');
  });

  // Запись внутри колбэка наблюдателя давала бы «ResizeObserver loop
  // completed»: удержание пишется в следующем кадре, один раз на кадр.
  it('writes the hold in the next frame, once per frame', () => {
    const { layer, surface } = makeSheet();
    holdSheetHeight(layer);

    resize(surface, 300);
    resize(surface, 347);
    expect(surface.style.minHeight).toBe('');
    expect(frames).toHaveLength(1);

    runFrames();
    expect(surface.style.minHeight).toBe('min(347px, 92%)');
  });

  // Закрытие и смена вида: удержание снимается, наблюдатель отпускает узел, а
  // кадр, который ещё не отработал, ничего уже не пишет.
  it('drops the hold, the observer and a pending frame once released', () => {
    const { layer, surface } = makeSheet();
    const release = holdSheetHeight(layer);
    resize(surface, 347);
    runFrames();
    resize(surface, 400);

    release();
    runFrames();

    expect(surface.style.minHeight).toBe('');
    expect(observers.every((observer) => observer.targets.length === 0)).toBe(true);
  });

  // Следующее открытие начинает с нуля: лист снова по содержимому.
  it('starts afresh on the next hold of the same surface', () => {
    const { layer, surface } = makeSheet();
    holdSheetHeight(layer)();
    holdSheetHeight(layer);

    resize(surface, 179);
    runFrames();

    expect(surface.style.minHeight).toBe('min(179px, 92%)');
  });
});

describe('resolveSheetTitle', () => {
  // Без своего заголовка — имя листа, и оно же его подписывает.
  it('falls back to the name and lets it name the sheet', () => {
    expect(resolveSheetTitle(undefined, 'Город')).toStrictEqual({
      text: 'Город',
      namesSheet: true,
    });
    // Пустая строка — как без пропа: убрать заголовок можно только `false`.
    expect(resolveSheetTitle('', 'Город')).toStrictEqual({ text: 'Город', namesSheet: true });
  });

  // Свой заголовок для глаз (WK-28.8): имя остаётся за `aria-label`.
  it('keeps its own title for the eye only', () => {
    expect(resolveSheetTitle('Роль · Т. Алиев', 'Роль: Т. Алиев')).toStrictEqual({
      text: 'Роль · Т. Алиев',
      namesSheet: false,
    });
  });

  // Лист, который начинается со своей шапки (WK-03.5), и лист без имени.
  it('draws no title on false or without a name', () => {
    expect(resolveSheetTitle(false, 'Страницы')).toStrictEqual({ text: null, namesSheet: false });
    expect(resolveSheetTitle(undefined, undefined)).toStrictEqual({
      text: null,
      namesSheet: false,
    });
  });
});
