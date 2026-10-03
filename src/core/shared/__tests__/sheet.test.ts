import { describe, expect, it } from 'vitest';
import { MENU_SHEET_MEDIA_QUERY } from '../../Menu/logic';
import {
  resolveSheetKeyboardInset,
  resolveSheetPresentation,
  resolveSheetTopInset,
  SHEET_MEDIA_QUERY,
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
