import { describe, expect, it } from 'vitest';
import { groupToggleClassNames as c } from '../classNames';
import {
  resolveGroupMoreClassName,
  resolveGroupToggleDotClassName,
  resolveGroupToggleView,
} from '../logic';

describe('resolveGroupToggleView', () => {
  it('по умолчанию — в таблице, раскрытая', () => {
    expect(resolveGroupToggleView({ expanded: true }).className).toBe(`${c.root} ${c.table}`);
  });

  it('над карточками, свёрнутая, класс потребителя', () => {
    expect(
      resolveGroupToggleView({ expanded: false, variant: 'card', className: 'x' }).className,
    ).toBe(`${c.root} ${c.card} ${c.collapsed} x`);
  });

  it('точка категории', () => {
    expect(resolveGroupToggleDotClassName('todo')).toBe(`${c.dot} ${c.dotTodo}`);
    expect(resolveGroupToggleDotClassName('progress')).toBe(`${c.dot} ${c.dotProgress}`);
    expect(resolveGroupToggleDotClassName('done')).toBe(`${c.dot} ${c.dotDone}`);
  });
});

describe('resolveGroupMoreClassName', () => {
  it('в таблице и над карточками', () => {
    expect(resolveGroupMoreClassName()).toBe(c.more);
    expect(resolveGroupMoreClassName('card', 'x')).toBe(`${c.more} ${c.moreCard} x`);
  });
});
