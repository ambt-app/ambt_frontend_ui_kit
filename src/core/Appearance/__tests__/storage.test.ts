import { afterEach, describe, expect, it, vi } from 'vitest';
import { APPEARANCE_STORAGE_KEY } from '../model/storage';
import type { AppearancePreference } from '../model/types';
import { isAppearancePreference } from '../utils/isAppearancePreference';
import { readAppearance } from '../utils/readAppearance';
import { writeAppearance } from '../utils/writeAppearance';

const VALID: AppearancePreference = { style: 'frost', scheme: 2, mode: 'system' };

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('isAppearancePreference', () => {
  it('принимает полный набор осей, включая предпочтение `system`', () => {
    expect(isAppearancePreference(VALID)).toBe(true);
  });

  it.each([
    ['не объект', 'tool'],
    ['null', null],
    ['чужая стилистика', { style: 'neon', scheme: 0, mode: 'light' }],
    ['схема вне диапазона', { style: 'tool', scheme: 3, mode: 'light' }],
    ['дробная схема', { style: 'tool', scheme: 1.5, mode: 'light' }],
    ['схема строкой', { style: 'tool', scheme: '1', mode: 'light' }],
    ['чужой режим', { style: 'tool', scheme: 0, mode: 'sepia' }],
    ['неполный набор', { style: 'tool', scheme: 0 }],
  ])('отвергает: %s', (_name, value) => {
    expect(isAppearancePreference(value)).toBe(false);
  });
});

describe('readAppearance', () => {
  it('возвращает записанное предпочтение', () => {
    writeAppearance(VALID);

    expect(readAppearance()).toStrictEqual(VALID);
  });

  // Регресс аудита перед 1.0.0: снапшот с лишними полями переживал перезагрузку
  // и циркулировал дальше через спреды — а он обязан быть «JSON ровно этой
  // формы» (ADR-026, решение 6).
  it('срезает лишние поля снапшота до трёх осей', () => {
    window.localStorage.setItem(
      APPEARANCE_STORAGE_KEY,
      JSON.stringify({ ...VALID, junk: 'payload' }),
    );

    expect(readAppearance()).toStrictEqual(VALID);
  });

  it('пустое хранилище — это отсутствие снапшота', () => {
    expect(readAppearance()).toBeNull();
  });

  it.each([
    ['битый JSON', '{'],
    ['годный JSON негодной формы', '{"style":"neon","scheme":0,"mode":"light"}'],
    ['снапшот из будущей версии', '{"style":"tool","scheme":7,"mode":"light"}'],
  ])('%s трактуется как отсутствие снапшота', (_name, raw) => {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, raw);

    expect(readAppearance()).toBeNull();
  });

  it('не роняет приложение, когда хранилище недоступно', () => {
    // Приватный режим части браузеров бросает на самом обращении.
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });

    expect(readAppearance()).toBeNull();
  });
});

describe('writeAppearance', () => {
  it('сообщает об успехе записи', () => {
    expect(writeAppearance(VALID)).toBe(true);
  });

  it('возвращает `false`, когда запись не удалась', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });

    expect(writeAppearance(VALID)).toBe(false);
  });
});
