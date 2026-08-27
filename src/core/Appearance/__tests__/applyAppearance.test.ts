import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppearanceModePreference } from '../model/types';
import { applyAppearance } from '../utils/applyAppearance';
import { resolveAppearanceMode } from '../utils/resolveAppearanceMode';

/** Подменяет `matchMedia` так, будто система просит тёмное. */
const mockSystemDark = (matches: boolean) => {
  const media = {
    matches,
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };

  vi.spyOn(window, 'matchMedia').mockReturnValue(media as unknown as MediaQueryList);

  return media;
};

afterEach(() => {
  for (const attribute of ['data-style', 'data-scheme', 'data-mode']) {
    document.documentElement.removeAttribute(attribute);
  }
  vi.restoreAllMocks();
});

describe('resolveAppearanceMode', () => {
  it.each<[AppearanceModePreference, string]>([
    ['light', 'light'],
    ['dark', 'dark'],
  ])('явный режим %s отдаётся как есть', (preference, expected) => {
    expect(resolveAppearanceMode(preference)).toBe(expected);
  });

  it('`system` разрешается по системной теме в момент вызова', () => {
    mockSystemDark(true);
    expect(resolveAppearanceMode('system')).toBe('dark');

    mockSystemDark(false);
    expect(resolveAppearanceMode('system')).toBe('light');
  });
});

describe('applyAppearance', () => {
  it('ставит три атрибута на корень документа', () => {
    applyAppearance({ style: 'brut', scheme: 1, mode: 'dark' });

    const root = document.documentElement;

    expect(root.getAttribute('data-style')).toBe('brut');
    expect(root.getAttribute('data-scheme')).toBe('1');
    expect(root.getAttribute('data-mode')).toBe('dark');
  });

  it('в атрибут уезжает разрешённый режим, а не предпочтение', () => {
    mockSystemDark(true);

    applyAppearance({ style: 'tool', scheme: 0, mode: 'system' });

    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
  });
});
