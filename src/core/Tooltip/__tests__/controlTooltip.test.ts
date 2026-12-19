import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOOLTIP_CLOSE_DELAY, TOOLTIP_OPEN_DELAY } from '../logic';
import { controlTooltip } from '../utils/controlTooltip';

/** jsdom не знает `PointerEvent` — мышиное событие с нужными полями. */
const pointer = (type: string, init: { pointerType?: string; buttons?: number } = {}): Event =>
  Object.assign(new MouseEvent(type, { bubbles: type === 'pointerdown', buttons: init.buttons }), {
    pointerType: init.pointerType ?? 'mouse',
  });

const key = (name: string): KeyboardEvent =>
  new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });

let card: HTMLElement;
let more: HTMLElement;
let root: HTMLElement;
let panel: HTMLElement;
let keyboard = true;
let stop: () => void;

const start = (focusTarget?: HTMLElement | null): void => {
  stop = controlTooltip({ root, panel, focusTarget });
};

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = `
    <article tabindex="0" aria-describedby="other">
      <span id="root"><button id="icon"></button><span id="tip" role="tooltip"></span></span>
      <button id="more"></button>
    </article>`;
  card = document.querySelector('article') as HTMLElement;
  more = document.getElementById('more') as HTMLElement;
  root = document.getElementById('root') as HTMLElement;
  panel = document.getElementById('tip') as HTMLElement;
  // jsdom по-своему считает :focus-visible; здесь важна только развилка.
  keyboard = true;
  const matches = Element.prototype.matches;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector) {
    return selector === ':focus-visible' ? keyboard : matches.call(this, selector);
  });
});

afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('controlTooltip', () => {
  it('opens on hover after a pause and closes after the pointer has left', () => {
    start();
    expect(panel.hidden).toBe(true);
    root.dispatchEvent(pointer('pointerenter'));
    vi.advanceTimersByTime(TOOLTIP_OPEN_DELAY - 1);
    expect(panel.hidden).toBe(true);
    vi.advanceTimersByTime(1);
    expect(panel.hidden).toBe(false);

    root.dispatchEvent(pointer('pointerleave'));
    vi.advanceTimersByTime(TOOLTIP_CLOSE_DELAY - 1);
    root.dispatchEvent(pointer('pointerenter'));
    vi.advanceTimersByTime(1000);
    expect(panel.hidden).toBe(false);
    root.dispatchEvent(pointer('pointerleave'));
    vi.advanceTimersByTime(TOOLTIP_CLOSE_DELAY);
    expect(panel.hidden).toBe(true);
  });

  it('ignores touch, a pressed button and a drag started before the panel', () => {
    start();
    root.dispatchEvent(pointer('pointerenter', { pointerType: 'touch' }));
    root.dispatchEvent(pointer('pointerenter', { buttons: 1 }));
    vi.advanceTimersByTime(1000);
    expect(panel.hidden).toBe(true);

    root.dispatchEvent(pointer('pointerenter'));
    root.dispatchEvent(pointer('pointerdown'));
    vi.advanceTimersByTime(1000);
    expect(panel.hidden).toBe(true);
  });

  it('opens at once on the keyboard focus of the target only', () => {
    start(card);
    more.focus();
    expect(panel.hidden).toBe(true);
    card.focus();
    expect(panel.hidden).toBe(false);
    more.focus();
    expect(panel.hidden).toBe(true);

    keyboard = false;
    card.focus();
    expect(panel.hidden).toBe(true);
  });

  it('takes Escape while it is shown and leaves it alone otherwise', () => {
    start(card);
    const idle = key('Escape');
    card.dispatchEvent(idle);
    expect(idle.defaultPrevented).toBe(false);

    card.focus();
    const taken = key('Escape');
    card.dispatchEvent(taken);
    expect(taken.defaultPrevented).toBe(true);
    expect(panel.hidden).toBe(true);
  });

  it('hides on Escape already handled below', () => {
    start(card);
    card.focus();
    card.addEventListener('keydown', (event) => event.preventDefault(), { once: true });
    card.dispatchEvent(key('Escape'));
    expect(panel.hidden).toBe(true);
  });

  // jsdom не знает `:modal` — диалог подменяется; сам `cancel` проверен в браузере
  // (история InModal).
  it('hides but leaves Escape to an open modal dialog', () => {
    const query = document.querySelector.bind(document);
    vi.spyOn(document, 'querySelector').mockImplementation((selector: string) =>
      selector === 'dialog:modal' ? document.createElement('dialog') : query(selector),
    );
    start(card);
    card.focus();
    const pressed = key('Escape');
    card.dispatchEvent(pressed);
    expect(panel.hidden).toBe(true);
    expect(pressed.defaultPrevented).toBe(false);
  });

  it('gives way to an action: Enter, space and a press anywhere', () => {
    start(card);
    for (const act of [
      () => card.dispatchEvent(key('Enter')),
      () => card.dispatchEvent(key(' ')),
      () => document.body.dispatchEvent(pointer('pointerdown')),
    ]) {
      card.focus();
      expect(panel.hidden).toBe(false);
      act();
      expect(panel.hidden).toBe(true);
      card.blur();
    }
  });

  describe('a press on the panel', () => {
    const REST = ['mousedown', 'pointerup', 'mouseup', 'click', 'contextmenu', 'dragstart'];
    const heard = vi.fn();

    beforeEach(() => {
      heard.mockClear();
      start(card);
      card.focus();
      for (const type of ['pointerdown', ...REST]) {
        card.addEventListener(type, (event) => heard(event.type));
      }
    });

    /** Событие на узле под курсором: после скрытия панели это карточка. */
    const fire = (type: string, node: Element = card): Event => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true });
      node.dispatchEvent(event);
      return event;
    };

    it('only hides it: the rest of the gesture does not reach the card', () => {
      fire('pointerdown', panel);
      expect(panel.hidden).toBe(true);
      for (const type of REST) {
        expect(fire(type).defaultPrevented).toBe(true);
      }
      expect(heard).not.toHaveBeenCalled();

      vi.runAllTimers();
      expect(fire('click').defaultPrevented).toBe(false);
      expect(heard).toHaveBeenCalledExactlyOnceWith('click');
    });

    it.each(['pointerdown', 'pointercancel'])('lets go when the release is lost: %s', (type) => {
      fire('pointerdown', panel);
      fire(type);
      heard.mockClear();
      fire('click');
      expect(heard).toHaveBeenCalledExactlyOnceWith('click');
    });

    it('on a real control hides the panel and reaches the control', () => {
      fire('pointerdown', more);
      expect(panel.hidden).toBe(true);
      expect(fire('click', more).defaultPrevented).toBe(false);
      expect(heard.mock.calls.flat()).toStrictEqual(['pointerdown', 'click']);
    });
  });

  it('describes the target next to foreign descriptions and cleans up', () => {
    start(card);
    expect(card.getAttribute('aria-describedby')).toBe('other tip');
    card.focus();
    stop();
    expect(card.getAttribute('aria-describedby')).toBe('other');
    expect(panel.hidden).toBe(true);
    card.blur();
    card.focus();
    expect(panel.hidden).toBe(true);
  });

  it('describes the wrapped element when there is no target', () => {
    start();
    const icon = document.getElementById('icon') as HTMLElement;
    expect(icon.getAttribute('aria-describedby')).toBe('tip');
    icon.focus();
    expect(panel.hidden).toBe(false);
    stop();
    expect(icon.hasAttribute('aria-describedby')).toBe(false);
  });

  // Потребитель меняет содержимое на месте: спиннер → значок.
  describe('when the wrapped element is replaced', () => {
    const replace = async (): Promise<HTMLElement> => {
      const next = document.createElement('button');
      vi.spyOn(next, 'getBoundingClientRect').mockReturnValue(new DOMRect(200, 100, 16, 16));
      document.getElementById('icon')?.replaceWith(next);
      // Наблюдатель — микрозадача.
      await Promise.resolve();
      return next;
    };

    it('moves the description and the keyboard focus to the new one', async () => {
      start();
      const old = document.getElementById('icon') as HTMLElement;
      const next = await replace();
      expect(old.hasAttribute('aria-describedby')).toBe(false);
      expect(next.getAttribute('aria-describedby')).toBe('tip');
      next.focus();
      expect(panel.hidden).toBe(false);
      expect([panel.style.left, panel.style.top]).toStrictEqual(['192px', '122px']);
      expect(panel.dataset.placement).toBe('bottom');
    });

    it('keeps a hovered panel at the new one and closes a panel of the lost focus', async () => {
      start();
      root.dispatchEvent(pointer('pointerenter'));
      vi.advanceTimersByTime(TOOLTIP_OPEN_DELAY);
      const next = await replace();
      expect(panel.hidden).toBe(false);
      expect(panel.style.left).toBe('192px');

      root.dispatchEvent(pointer('pointerleave'));
      vi.advanceTimersByTime(TOOLTIP_CLOSE_DELAY);
      next.focus();
      expect(panel.hidden).toBe(false);
      next.replaceWith(document.createElement('button'));
      await Promise.resolve();
      expect(panel.hidden).toBe(true);
    });

    it('keeps the card as the focus target', async () => {
      start(card);
      const next = await replace();
      expect(next.hasAttribute('aria-describedby')).toBe(false);
      expect(card.getAttribute('aria-describedby')).toBe('other tip');
    });
  });

  it('anchors to the wrapper around bare text', () => {
    root.replaceChildren('текст', panel);
    start();
    expect(root.getAttribute('aria-describedby')).toBe('tip');
  });

  it('goes to the top layer while shown and leaves it when hidden', () => {
    const show = vi.fn();
    const hide = vi.fn();
    Object.assign(panel, { showPopover: show, hidePopover: hide });
    start(card);
    card.focus();
    expect(show).toHaveBeenCalledTimes(1);
    expect(panel.getAttribute('popover')).toBe('manual');
    card.blur();
    expect(hide).toHaveBeenCalledTimes(1);
  });

  it('places the panel again when its text arrives after the show', async () => {
    start(card);
    const icon = document.getElementById('icon') as HTMLElement;
    vi.spyOn(icon, 'getBoundingClientRect').mockReturnValue(new DOMRect(900, 100, 16, 16));
    // Пустая панель — 0×0 (стили прячут её), с текстом — 180×30.
    vi.spyOn(panel, 'getBoundingClientRect').mockImplementation(() =>
      panel.textContent ? new DOMRect(0, 0, 180, 30) : new DOMRect(0, 0, 0, 0),
    );
    card.focus();
    expect(panel.style.left).toBe('892px');

    panel.textContent = 'Д. Соколова';
    // Наблюдатель — микрозадача.
    await Promise.resolve();
    // Окно jsdom 1024 в ширину: панель 180 прижата к краю, а не торчит за него.
    expect(panel.style.left).toBe(`${window.innerWidth - 8 - 180}px`);
  });

  it('places the panel again when React changes the text node in place', async () => {
    start(card);
    const icon = document.getElementById('icon') as HTMLElement;
    vi.spyOn(icon, 'getBoundingClientRect').mockReturnValue(new DOMRect(990, 100, 16, 16));
    // Ширина панели по тексту: «Loading…» уже имён.
    vi.spyOn(panel, 'getBoundingClientRect').mockImplementation(() =>
      panel.textContent ? new DOMRect(0, 0, panel.textContent.length * 10, 30) : new DOMRect(),
    );
    panel.textContent = 'Loading…';
    card.focus();
    expect(panel.style.left).toBe(`${window.innerWidth - 8 - 80}px`);
    // Запись о первом тексте (childList) разбираем сейчас, чтобы ниже сработал только characterData.
    await Promise.resolve();

    // Как у React: единственный текстовый узел меняют по месту (`nodeValue`).
    (panel.firstChild as Text).nodeValue = 'Д. Соколова, К. Кузнецова';
    await Promise.resolve();
    expect(panel.style.left).toBe(`${window.innerWidth - 8 - 250}px`);
  });

  it('does not place a hidden panel when its text changes', async () => {
    start(card);
    const place = vi.spyOn(panel, 'getBoundingClientRect');
    panel.textContent = 'Д. Соколова';
    await Promise.resolve();
    expect(place).not.toHaveBeenCalled();
  });

  it('follows the anchor on scroll', () => {
    start(card);
    card.focus();
    const icon = document.getElementById('icon') as HTMLElement;
    vi.spyOn(icon, 'getBoundingClientRect').mockReturnValue(new DOMRect(200, 100, 16, 16));
    window.dispatchEvent(new Event('scroll'));
    expect([panel.style.left, panel.style.top]).toStrictEqual(['192px', '122px']);
  });
});
