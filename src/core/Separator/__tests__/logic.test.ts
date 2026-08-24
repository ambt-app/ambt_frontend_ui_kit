import { describe, expect, it } from 'vitest';
import { separatorClassNames } from '../classNames';
import { resolveSeparatorView } from '../logic';

describe('resolveSeparatorView', () => {
  it('returns the root and line class names', () => {
    const view = resolveSeparatorView({});

    expect(view.className).toBe(separatorClassNames.root);
    expect(view.lineClassName).toBe(separatorClassNames.line);
  });

  it('exposes the separator role and its orientation', () => {
    const view = resolveSeparatorView({});

    expect(view.role).toBe('separator');
    expect(view.ariaOrientation).toBe('horizontal');
  });

  it('appends the consumer className last', () => {
    expect(resolveSeparatorView({ className: 'menu-divider' }).className).toBe(
      `${separatorClassNames.root} menu-divider`,
    );
  });

  it('leaves no trailing space when the consumer className is empty', () => {
    expect(resolveSeparatorView({ className: '' }).className).toBe(separatorClassNames.root);
  });
});
