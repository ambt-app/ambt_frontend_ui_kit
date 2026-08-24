import { describe, expect, it } from 'vitest';
import { avatarClassNames } from '../classNames';
import { resolveAvatarView } from '../logic';

describe('resolveAvatarView', () => {
  it('defaults to 36px and the secondary tone', () => {
    expect(resolveAvatarView({}).className).toBe(
      `${avatarClassNames.root} ${avatarClassNames.size36} ${avatarClassNames.secondary}`,
    );
  });

  it('applies the 40px size', () => {
    expect(resolveAvatarView({ size: 40 }).className).toContain(avatarClassNames.size40);
  });

  it('applies the on-color tone', () => {
    expect(resolveAvatarView({ tone: 'on-color' }).className).toContain(avatarClassNames.onColor);
  });

  it('appends the consumer className last', () => {
    expect(resolveAvatarView({ className: 'row-avatar' }).className.endsWith('row-avatar')).toBe(
      true,
    );
  });
});
