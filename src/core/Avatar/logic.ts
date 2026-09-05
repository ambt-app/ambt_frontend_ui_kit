import { avatarClassNames } from './classNames';
import type { AvatarSize, AvatarTone, AvatarView, AvatarViewInput } from './model/types';

const sizeClass: Record<AvatarSize, string> = {
  20: avatarClassNames.size20,
  24: avatarClassNames.size24,
  30: avatarClassNames.size30,
};

const toneClass: Record<AvatarTone, string> = {
  primary: avatarClassNames.primary,
  secondary: avatarClassNames.secondary,
  'on-color': avatarClassNames.onColor,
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
