import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { observeModalOverflow, readModalOverflow } from '../overflow';

/** jsdom раскладку не считает: высоты и прокрутку задаём сами. */
const makeBody = ({ scroll = 100, client = 100, top = 0 } = {}) => {
  const body = document.createElement('div');
  const metrics = { scroll, client, top };
  Object.defineProperty(body, 'scrollHeight', { get: () => metrics.scroll });
  Object.defineProperty(body, 'clientHeight', { get: () => metrics.client });
  Object.defineProperty(body, 'scrollTop', { get: () => metrics.top });
  document.body.append(body);
  return { body, metrics };
};

describe('readModalOverflow', () => {
  it('reports no overflow for a body that fits', () => {
    expect(readModalOverflow(makeBody({ scroll: 100, client: 100 }).body)).toStrictEqual({
      overflow: false,
      end: true,
    });
  });

  // Округления `scrollHeight` и `clientHeight` расходятся на пиксель — это не прокрутка.
  it('ignores a one-pixel rounding difference', () => {
    expect(readModalOverflow(makeBody({ scroll: 101, client: 100 }).body).overflow).toBe(false);
  });

  it('reports overflow and whether the scroll reached the end', () => {
    expect(readModalOverflow(makeBody({ scroll: 300, client: 100, top: 0 }).body)).toStrictEqual({
      overflow: true,
      end: false,
    });
    expect(readModalOverflow(makeBody({ scroll: 300, client: 100, top: 200 }).body)).toStrictEqual({
      overflow: true,
      end: true,
    });
  });

  it('survives a missing body', () => {
    expect(readModalOverflow(null)).toStrictEqual({ overflow: false, end: true });
  });
});

describe('observeModalOverflow', () => {
  let resizeCallbacks: (() => void)[];
  let observed: Element[];
  let mutationCallbacks: (() => void)[];

  beforeEach(() => {
    resizeCallbacks = [];
    observed = [];
    mutationCallbacks = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resizeCallbacks.push(callback);
        }
        observe(target: Element) {
          observed.push(target);
        }
        disconnect() {
          observed = [];
        }
      },
    );
    vi.stubGlobal(
      'MutationObserver',
      class {
        constructor(callback: () => void) {
          mutationCallbacks.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('reports an already scrolling body right away', () => {
    const { body } = makeBody({ scroll: 300, client: 100 });
    const onChange = vi.fn();

    observeModalOverflow(body, onChange);

    expect(onChange).toHaveBeenCalledWith({ overflow: true, end: false });
  });

  it('stays silent for a body that fits', () => {
    const onChange = vi.fn();

    observeModalOverflow(makeBody().body, onChange);

    expect(onChange).not.toHaveBeenCalled();
  });

  // Тело упирается в потолок диалога и перестаёт менять размер — растут дети.
  // Поэтому наблюдаются и они, а не одно тело.
  it('watches the body children, and re-watches them when the list changes', () => {
    const { body, metrics } = makeBody();
    const first = document.createElement('p');
    body.append(first);
    const onChange = vi.fn();

    observeModalOverflow(body, onChange);
    expect(observed).toStrictEqual([body, first]);

    const second = document.createElement('p');
    body.append(second);
    metrics.scroll = 400;
    mutationCallbacks[0]?.();

    expect(observed).toStrictEqual([body, first, second]);
    expect(onChange).toHaveBeenLastCalledWith({ overflow: true, end: false });
  });

  it('recomputes on every resize and reports only real changes', () => {
    const { body, metrics } = makeBody();
    const onChange = vi.fn();
    observeModalOverflow(body, onChange);

    metrics.scroll = 400;
    resizeCallbacks[0]?.();
    resizeCallbacks[0]?.();
    expect(onChange).toHaveBeenCalledTimes(1);

    metrics.scroll = 100;
    resizeCallbacks[0]?.();
    expect(onChange).toHaveBeenLastCalledWith({ overflow: false, end: true });
  });

  // Пересчёт после изменения размеров — в кадре, а не в колбэке наблюдателя:
  // правка полей внутри колбэка давала бы «ResizeObserver loop completed».
  it('defers the resize recompute to the next frame', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    const { body, metrics } = makeBody();
    const onChange = vi.fn();
    observeModalOverflow(body, onChange);

    metrics.scroll = 400;
    resizeCallbacks[0]?.();
    resizeCallbacks[0]?.();
    expect(onChange).not.toHaveBeenCalled();
    expect(frames).toHaveLength(1);

    frames[0]?.(0);
    expect(onChange).toHaveBeenCalledWith({ overflow: true, end: false });
  });

  it('tracks the end of the scroll on scroll events', () => {
    const { body, metrics } = makeBody({ scroll: 400, client: 100 });
    const onChange = vi.fn();
    observeModalOverflow(body, onChange);

    metrics.top = 300;
    body.dispatchEvent(new Event('scroll'));

    expect(onChange).toHaveBeenLastCalledWith({ overflow: true, end: true });
  });

  it('stops listening once detached', () => {
    const { body, metrics } = makeBody({ scroll: 400, client: 100 });
    const onChange = vi.fn();
    const detach = observeModalOverflow(body, onChange);
    onChange.mockClear();

    detach();
    metrics.top = 300;
    body.dispatchEvent(new Event('scroll'));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('survives a missing body', () => {
    expect(() => observeModalOverflow(null, vi.fn())()).not.toThrow();
  });
});
