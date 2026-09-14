import { describe, expect, it } from 'vitest';
import { isTopOpenMenu, registerOpenMenu } from '../utils/openMenuStack';

describe('openMenuStack', () => {
  // Ревью «поведение», 5: Esc — последнему открытому меню.
  it('keeps the last opened menu on top and hands the top back on close', () => {
    const board = {};
    const task = {};
    const closeBoard = registerOpenMenu(board);
    expect(isTopOpenMenu(board)).toBe(true);

    const closeTask = registerOpenMenu(task);
    expect(isTopOpenMenu(task)).toBe(true);
    expect(isTopOpenMenu(board)).toBe(false);

    closeTask();
    expect(isTopOpenMenu(board)).toBe(true);

    // Закрыть нижнее раньше верхнего — верхнее остаётся верхним.
    const again = registerOpenMenu(task);
    closeBoard();
    expect(isTopOpenMenu(task)).toBe(true);
    again();
    expect(isTopOpenMenu(task)).toBe(false);
  });

  it('ignores a repeated close', () => {
    const menu = {};
    const close = registerOpenMenu(menu);
    close();
    close();

    expect(isTopOpenMenu(menu)).toBe(false);
  });
});
