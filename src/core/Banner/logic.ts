import { bannerClassNames } from './classNames';
import type { BannerTone, BannerView, BannerViewInput } from './model/types';

const toneClass: Record<BannerTone, string> = {
  info: bannerClassNames.info,
  warning: bannerClassNames.warning,
  danger: bannerClassNames.danger,
  neutral: bannerClassNames.neutral,
  notice: bannerClassNames.notice,
  unread: bannerClassNames.unread,
};

export const resolveBannerView = ({
  tone = 'info',
  attention = false,
  hasIcon = true,
  hasTitle = true,
  hasDescription = true,
  hasAction = false,
  className,
}: BannerViewInput): BannerView => ({
  rootClassName: [
    bannerClassNames.root,
    toneClass[tone],
    // Рамка --warn нарисована только у плашки над страницей.
    tone === 'notice' && attention ? bannerClassNames.attention : undefined,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  iconClassName: bannerClassNames.icon,
  copyClassName: bannerClassNames.copy,
  titleClassName: bannerClassNames.title,
  descriptionClassName: bannerClassNames.description,
  actionClassName: bannerClassNames.action,
  showIcon: hasIcon,
  showTitle: hasTitle,
  showDescription: hasDescription,
  showAction: hasAction,
  role: tone === 'danger' ? 'alert' : 'status',
});
