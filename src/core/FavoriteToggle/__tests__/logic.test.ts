import { describe, expect, it } from 'vitest';
import { favoriteToggleClassNames as c } from '../classNames';
import { resolveFavoriteToggleView } from '../logic';

describe('resolveFavoriteToggleView', () => {
  it('по умолчанию — карточка: без рамки, значок 18', () => {
    expect(resolveFavoriteToggleView({ pressed: false })).toStrictEqual({
      className: `${c.root} ${c.ghostCompact}`,
      iconSize: 18,
    });
  });

  it('менеджер фильтров — 32 / 18', () => {
    expect(resolveFavoriteToggleView({ pressed: false, variant: 'ghost-list' })).toStrictEqual({
      className: `${c.root} ${c.ghostList}`,
      iconSize: 18,
    });
  });

  it('в рамке reveal не действует', () => {
    expect(
      resolveFavoriteToggleView({ pressed: false, variant: 'outline', reveal: true }).className,
    ).toBe(`${c.root} ${c.outline}`);
  });

  it('шапка доски — 20, шторка — 16', () => {
    expect(resolveFavoriteToggleView({ pressed: false, variant: 'ghost' }).iconSize).toBe(20);
    expect(resolveFavoriteToggleView({ pressed: false, variant: 'outline' }).iconSize).toBe(16);
  });

  it('отмеченная — pressed и никогда не прячется', () => {
    expect(
      resolveFavoriteToggleView({ pressed: true, reveal: true, className: 'x' }).className,
    ).toBe(`${c.root} ${c.ghostCompact} ${c.pressed} x`);
    expect(resolveFavoriteToggleView({ pressed: false, reveal: true }).className).toBe(
      `${c.root} ${c.ghostCompact} ${c.reveal}`,
    );
  });
});
