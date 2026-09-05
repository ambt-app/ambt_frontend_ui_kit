import { describe, expect, it } from 'vitest';
import { avatarClassNames } from '../classNames';
import { resolveAvatarView } from '../logic';

describe('resolveAvatarView', () => {
  it('defaults to 24px and the primary tone', () => {
    expect(resolveAvatarView({}).className).toBe(
      `${avatarClassNames.root} ${avatarClassNames.size24} ${avatarClassNames.primary}`,
    );
  });

  it('крупная плашка получает свой класс', () => {
    expect(resolveAvatarView({ size: 64 }).className).toContain(avatarClassNames.size64);
    expect(resolveAvatarView({ size: 76 }).className).toContain(avatarClassNames.size76);
  });

  it('applies the 20px size', () => {
    expect(resolveAvatarView({ size: 20 }).className).toContain(avatarClassNames.size20);
  });

  it('applies the 30px size', () => {
    expect(resolveAvatarView({ size: 30 }).className).toContain(avatarClassNames.size30);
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
