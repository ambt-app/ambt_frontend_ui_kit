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

  // AMBT-653: пустое ЛС в кадре emptyDm.
  it('плашка 48 получает свой класс и остаётся в малом семействе', () => {
    expect(resolveAvatarView({ size: 48 }).className).toBe(
      `${avatarClassNames.root} ${avatarClassNames.size48} ${avatarClassNames.primary}`,
    );
  });

  it('applies the 20px size', () => {
    expect(resolveAvatarView({ size: 20 }).className).toContain(avatarClassNames.size20);
  });

  // Кегль 9 у стороны 20 (прототип :492, :1152) — свойство самого класса
  // стороны, а не отдельной ступени: второго модификатора кегля у плашки нет.
  it('gives the 20px plate no initials modifier beyond its size class', () => {
    expect(resolveAvatarView({ size: 20 }).className).toBe(
      `${avatarClassNames.root} ${avatarClassNames.size20} ${avatarClassNames.primary}`,
    );
    expect(Object.values(avatarClassNames).some((name) => name.includes('initials'))).toBe(false);
  });

  // K-14: строка подсказки упоминаний — плашка 26.
  it('applies the 26px size', () => {
    expect(resolveAvatarView({ size: 26 }).className).toContain(avatarClassNames.size26);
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
