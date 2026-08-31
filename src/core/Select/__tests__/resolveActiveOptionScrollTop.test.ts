import { describe, expect, it } from 'vitest';
import { resolveActiveOptionScrollTop } from '../logic';
import type { SelectOptionScrollInput } from '../model/types';

/**
 * Панель на пять пунктов: список 184px видимой зоны, отступ 5px сверху и снизу,
 * пункт 37px. Числа сняты с живого Long List, чтобы проверка совпадала с тем,
 * что видно на экране.
 */
const OPTION = 37;
const geometry = (patch: Partial<SelectOptionScrollInput> = {}): SelectOptionScrollInput => ({
  scrollTop: 0,
  clientHeight: 184,
  paddingTop: 5,
  paddingBottom: 5,
  optionTop: 5,
  optionHeight: OPTION,
  ...patch,
});

describe('resolveActiveOptionScrollTop', () => {
  it('видимый пункт не двигает список', () => {
    // Третий пункт при прокрутке в начале виден целиком.
    const input = geometry({ optionTop: 5 + OPTION * 2 });

    expect(resolveActiveOptionScrollTop(input)).toBe(0);
  });

  it('пункт ниже видимой зоны подводится нижним краем', () => {
    // Шестой пункт: первый, который в пять не помещается.
    const optionTop = 5 + OPTION * 5;
    const result = resolveActiveOptionScrollTop(geometry({ optionTop }));

    expect(result).toBe(optionTop + OPTION + 5 - 184);
    // И этого ровно хватает, чтобы низ пункта оказался внутри зоны.
    expect(optionTop + OPTION - result).toBeLessThanOrEqual(184 - 5);
  });

  it('пункт выше видимой зоны подводится верхним краем', () => {
    const optionTop = 5 + OPTION * 2;
    const result = resolveActiveOptionScrollTop(geometry({ optionTop, scrollTop: 400 }));

    expect(result).toBe(optionTop - 5);
  });

  it('первый пункт возвращает список в самое начало', () => {
    expect(resolveActiveOptionScrollTop(geometry({ scrollTop: 900 }))).toBe(0);
  });

  /**
   * Пункт с пояснением бывает выше самой зоны — тогда низ подвести нельзя, не
   * спрятав верх. Показываем начало пункта: подпись важнее хвоста.
   */
  it('пункт крупнее видимой зоны показывается с начала', () => {
    const input = geometry({ clientHeight: 60, optionTop: 200, optionHeight: 120 });

    expect(resolveActiveOptionScrollTop(input)).toBe(195);
  });

  it('прокрутка не уходит в минус', () => {
    const input = geometry({ paddingTop: 12, optionTop: 4, scrollTop: 30 });

    expect(resolveActiveOptionScrollTop(input)).toBe(0);
  });
});
