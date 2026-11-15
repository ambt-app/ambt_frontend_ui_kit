import { describe, expect, it } from 'vitest';
import { avatarClassNames } from '../../Avatar/classNames';
import { avatarStackClassNames } from '../classNames';
import {
  AVATAR_STACK_DEFAULT_MAX,
  resolveAvatarStackLabel,
  resolveAvatarStackLayout,
  resolveAvatarStackView,
} from '../logic';

const NAMES = ['К. Кузнецова', 'Д. Соколова', 'М. Орлов', 'Т. Алиев', 'Бывший участник'];

describe('resolveAvatarStackLayout', () => {
  // K-13: до трёх плашек, дальше «+N».
  it('defaults to three plates', () => {
    expect(AVATAR_STACK_DEFAULT_MAX).toBe(3);
  });

  it.each<[number, number, number]>([
    [0, 0, 0],
    [1, 1, 0],
    [3, 3, 0],
    [4, 3, 1],
    // NF-08.1: пять наблюдателей — три плашки и «+2».
    [5, 3, 2],
  ])('%i people → %i plates and +%i', (count, visible, overflow) => {
    expect(resolveAvatarStackLayout({ count })).toStrictEqual({ visible, overflow });
  });

  it('honours a custom max and clamps nonsense to one plate', () => {
    expect(resolveAvatarStackLayout({ count: 5, max: 4 })).toStrictEqual({
      visible: 4,
      overflow: 1,
    });
    expect(resolveAvatarStackLayout({ count: 5, max: 0 })).toStrictEqual({
      visible: 1,
      overflow: 4,
    });
  });
});

describe('resolveAvatarStackLabel', () => {
  const formatOverflow = (count: number) => `и ещё ${count}`;

  // Доступное имя кадра NF-08.2.
  it('names the listed people and the rest', () => {
    expect(resolveAvatarStackLabel({ names: NAMES, label: 'Наблюдатели', formatOverflow })).toBe(
      'Наблюдатели: К. Кузнецова, Д. Соколова, М. Орлов и ещё 2',
    );
  });

  it('lists everyone when nobody overflows', () => {
    expect(resolveAvatarStackLabel({ names: NAMES.slice(0, 2), label: 'Наблюдатели' })).toBe(
      'Наблюдатели: К. Кузнецова, Д. Соколова',
    );
  });

  it('falls back to an English tail and to names alone', () => {
    expect(resolveAvatarStackLabel({ names: NAMES })).toBe(
      'К. Кузнецова, Д. Соколова, М. Орлов and 2 more',
    );
  });

  // NF-08.3: «Никто не следит».
  it('uses the empty text for an empty stack', () => {
    expect(
      resolveAvatarStackLabel({ names: [], label: 'Наблюдатели', emptyText: 'Никто не следит' }),
    ).toBe('Наблюдатели: Никто не следит');
    expect(resolveAvatarStackLabel({ names: [], label: 'Наблюдатели' })).toBe('Наблюдатели');
    expect(resolveAvatarStackLabel({ names: [] })).toBe('');
  });
});

describe('resolveAvatarStackView', () => {
  it('defaults to the panel ring and a static stack', () => {
    expect(resolveAvatarStackView({}).className).toBe(
      `${avatarStackClassNames.root} ${avatarStackClassNames.ringPanel}`,
    );
  });

  it('marks the interactive stack and the chosen ring', () => {
    expect(
      resolveAvatarStackView({ ring: 'page', interactive: true, className: 'x' }).className,
    ).toBe(
      `${avatarStackClassNames.root} ${avatarStackClassNames.ringPage} ${avatarStackClassNames.interactive} x`,
    );
  });

  // «+N» — плашка той же геометрии, что Avatar, но без тона.
  it('gives +N the avatar geometry of the stack size', () => {
    const { moreClassName } = resolveAvatarStackView({ size: 24 });

    expect(moreClassName.split(' ')).toStrictEqual([
      avatarClassNames.root,
      avatarClassNames.size24,
      avatarStackClassNames.item,
      avatarStackClassNames.more,
    ]);
    expect(resolveAvatarStackView({}).moreClassName).toContain(avatarClassNames.size26);
  });
});
