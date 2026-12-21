import { avatarClassNames } from './classNames';
import type { AvatarSize, AvatarTone, AvatarView, AvatarViewInput } from './model/types';

const sizeClass: Record<AvatarSize, string> = {
  20: avatarClassNames.size20,
  22: avatarClassNames.size22,
  24: avatarClassNames.size24,
  26: avatarClassNames.size26,
  28: avatarClassNames.size28,
  30: avatarClassNames.size30,
  32: avatarClassNames.size32,
  40: avatarClassNames.size40,
  48: avatarClassNames.size48,
  64: avatarClassNames.size64,
  76: avatarClassNames.size76,
};

const toneClass: Record<AvatarTone, string> = {
  primary: avatarClassNames.primary,
  secondary: avatarClassNames.secondary,
  'on-color': avatarClassNames.onColor,
  former: avatarClassNames.former,
};

export const resolveAvatarView = ({
  size = 24,
  tone = 'primary',
  className,
}: AvatarViewInput): AvatarView => ({
  className: [avatarClassNames.root, sizeClass[size], toneClass[tone], className]
    .filter(Boolean)
    .join(' '),
});
