import { avatarClassNames } from './classNames';
import type { AvatarSize, AvatarTone, AvatarView, AvatarViewInput } from './model/types';

const sizeClass: Record<AvatarSize, string> = {
  36: avatarClassNames.size36,
  40: avatarClassNames.size40,
};

const toneClass: Record<AvatarTone, string> = {
  secondary: avatarClassNames.secondary,
  'on-color': avatarClassNames.onColor,
};

export const resolveAvatarView = ({
  size = 36,
  tone = 'secondary',
  className,
}: AvatarViewInput): AvatarView => ({
  className: [avatarClassNames.root, sizeClass[size], toneClass[tone], className]
    .filter(Boolean)
    .join(' '),
});
