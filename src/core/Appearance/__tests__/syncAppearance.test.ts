import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APPEARANCE_CHANGED_EVENT } from '../model/events';
import { APPEARANCE_STORAGE_KEY, DEFAULT_APPEARANCE } from '../model/storage';
import type { AppearancePreference } from '../model/types';
import { notifyAppearanceChanged } from '../utils/notifyAppearanceChanged';
import { readAppearance } from '../utils/readAppearance';
import { syncAppearance } from '../utils/syncAppearance';

const listeners = new Set<() => void>();
let systemDark = false;

/** `matchMedia` с управляемой темой: тест дёргает `change` сам. */
const installMedia = () => {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        get matches() {
          return systemDark;
        },
        media: query,
        onchange: null,
        addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as MediaQueryList,
  );
};

const emitSystemChange = (dark: boolean) => {
  systemDark = dark;
  for (const listener of listeners) {
    listener();
  }
};

const mode = () => document.documentElement.getAttribute('data-mode');
const style = () => document.documentElement.getAttribute('data-style');

let stop: () => void;

beforeEach(() => {
  systemDark = false;
  listeners.clear();
  installMedia();
});

afterEach(() => {
  stop?.();
  window.localStorage.clear();
  for (const attribute of ['data-style', 'data-scheme', 'data-mode']) {
    document.documentElement.removeAttribute(attribute);
  }
  vi.restoreAllMocks();
});

describe('syncAppearance', () => {
  it('без снапшота применяет дефолтную комбинацию', () => {
    stop = syncAppearance();

    expect(style()).toBe(DEFAULT_APPEARANCE.style);
    expect(mode()).toBe('light');
  });

  it('применяет сохранённый снапшот при старте', () => {
    const saved: AppearancePreference = { style: 'glass', scheme: 2, mode: 'dark' };
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(saved));

    stop = syncAppearance();

    expect(style()).toBe('glass');
    expect(document.documentElement.getAttribute('data-scheme')).toBe('2');
    expect(mode()).toBe('dark');
  });

  it('по событию применяет и сохраняет выбор', () => {
    stop = syncAppearance();

    notifyAppearanceChanged({ style: 'frost', scheme: 1, mode: 'dark' });

    expect(style()).toBe('frost');
    expect(readAppearance()).toStrictEqual({ style: 'frost', scheme: 1, mode: 'dark' });
  });

  it('лишние поля из события не доезжают до снапшота', () => {
    stop = syncAppearance();

    // Гард пропускает объект с лишними полями (форма осей годная) — но в
    // хранилище обязаны уехать ровно три оси.
    const bloated = { style: 'frost', scheme: 1, mode: 'dark', junk: 'payload' };
    window.dispatchEvent(new CustomEvent(APPEARANCE_CHANGED_EVENT, { detail: bloated }));

    expect(JSON.parse(window.localStorage.getItem(APPEARANCE_STORAGE_KEY) ?? 'null')).toStrictEqual(
      { style: 'frost', scheme: 1, mode: 'dark' },
    );
  });

  it('негодное намерение игнорируется целиком', () => {
    stop = syncAppearance();

    // Намеренно негодная форма: снапшот приходит из чужого микрофронтенда, и
    // типизация там ничего не гарантирует — гард обязан отработать в рантайме.
    const hostile = { style: 'neon', scheme: 0, mode: 'light' } as unknown as AppearancePreference;
    window.dispatchEvent(new CustomEvent(APPEARANCE_CHANGED_EVENT, { detail: hostile }));

    expect(style()).toBe(DEFAULT_APPEARANCE.style);
    expect(readAppearance()).toBeNull();
  });

  it('перекрашивает документ, даже если снапшот не записался', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    stop = syncAppearance();

    notifyAppearanceChanged({ style: 'brut', scheme: 0, mode: 'dark' });

    expect(style()).toBe('brut');
  });

  it('при предпочтении `system` следует за темой ОС на лету', () => {
    stop = syncAppearance();
    notifyAppearanceChanged({ style: 'tool', scheme: 0, mode: 'system' });
    expect(mode()).toBe('light');

    emitSystemChange(true);

    expect(mode()).toBe('dark');
    // В хранилище остаётся предпочтение, а не разрешённое значение.
    expect(readAppearance()?.mode).toBe('system');
  });

  it('при явном режиме тема ОС ничего не меняет', () => {
    stop = syncAppearance();
    notifyAppearanceChanged({ style: 'tool', scheme: 0, mode: 'light' });

    emitSystemChange(true);

    expect(mode()).toBe('light');
  });

  it('после отписки события и системная тема больше не действуют', () => {
    stop = syncAppearance();
    stop();

    notifyAppearanceChanged({ style: 'glass', scheme: 1, mode: 'system' });
    emitSystemChange(true);

    expect(style()).toBe(DEFAULT_APPEARANCE.style);
    expect(mode()).toBe('light');
  });
});
