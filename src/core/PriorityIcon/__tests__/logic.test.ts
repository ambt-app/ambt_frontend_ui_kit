import { describe, expect, it } from 'vitest';
import { priorityIconClassNames as cls } from '../classNames';
import {
  defaultPriorityIconLabel,
  isPriorityLevel,
  PRIORITY_LEVELS,
  resolvePriorityIconView,
} from '../logic';

describe('resolvePriorityIconView (K-54)', () => {
  it('lists five levels from highest to lowest', () => {
    expect(PRIORITY_LEVELS).toEqual(['highest', 'high', 'medium', 'low', 'lowest']);
    expect(Object.isFrozen(PRIORITY_LEVELS)).toBe(true);
  });

  it('is hidden without a level and for an unknown value', () => {
    expect(resolvePriorityIconView({}).visible).toBe(false);
    expect(resolvePriorityIconView({ level: null }).visible).toBe(false);
    // Значение с сервера новее кита — не рисуем, а не падаем.
    expect(resolvePriorityIconView({ level: 'urgent' as never })).toMatchObject({
      visible: false,
      level: null,
    });
  });

  it.each(PRIORITY_LEVELS)('takes the level class for %s', (level) => {
    const view = resolvePriorityIconView({ level });
    expect(view.visible).toBe(true);
    expect(view.level).toBe(level);
    expect(view.className.split(' ')).toEqual([cls.root, cls[level], cls.size16]);
  });

  it('applies the size and the consumer class', () => {
    expect(resolvePriorityIconView({ level: 'low', size: 12, className: 'x' }).className).toBe(
      `${cls.root} ${cls.low} ${cls.size12} x`,
    );
    expect(resolvePriorityIconView({ level: 'low', size: 15 }).className).toContain(cls.size15);
  });

  it('guards the level and names it in English by default', () => {
    expect(isPriorityLevel('medium')).toBe(true);
    expect(isPriorityLevel('none')).toBe(false);
    expect(isPriorityLevel(3)).toBe(false);
    expect(defaultPriorityIconLabel('highest')).toBe('Priority: Highest');
  });
});
