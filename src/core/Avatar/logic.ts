import { avatarClassNames } from './classNames';
import type { AvatarSize, AvatarTone, AvatarView, AvatarViewInput } from './model/types';

const sizeClass: Record<AvatarSize, string> = {
  20: avatarClassNames.size20,
  24: avatarClassNames.size24,
  28: avatarClassNames.size28,
  30: avatarClassNames.size30,
  64: avatarClassNames.size64,
  76: avatarClassNames.size76,
};

const toneClass: Record<AvatarTone, string> = {
  primary: avatarClassNames.primary,
  secondary: avatarClassNames.secondary,
  'on-color': avatarClassNames.onColor,
};

export const resolveAvatarView = ({
  size = 24,
  tone = 'primary',
  initialsSize = 'default',
  className,
}: AvatarViewInput): AvatarView => ({
  className: [
    avatarClassNames.root,
    sizeClass[size],
    toneClass[tone],
    // Ступень выше есть только у стороны 20: на других модификатор был бы
    // обещанием, которого стили не держат.
    size === 20 && initialsSize === 'large' ? avatarClassNames.initialsLarge : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
});
