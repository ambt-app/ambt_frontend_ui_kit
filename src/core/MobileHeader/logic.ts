import { mobileHeaderClassNames } from './classNames';
import type { MobileHeaderView, MobileHeaderViewInput } from './model/types';

export const resolveMobileHeaderView = ({
  open = false,
  stuck = false,
  hasLogo = true,
  hasItems = false,
  hasLogout = false,
  hasVersion = false,
  className,
}: MobileHeaderViewInput): MobileHeaderView => ({
  className: [
    mobileHeaderClassNames.root,
    open ? mobileHeaderClassNames.open : null,
    stuck ? mobileHeaderClassNames.stuck : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  showOverlay: open,
  toggleAriaExpanded: open,
  toggleAriaLabel: open ? 'Close menu' : 'Open menu',
  showLogo: hasLogo,
  showNav: hasItems,
  showLogout: hasLogout,
  showVersion: hasVersion,
  itemClassName: (active) =>
    [mobileHeaderClassNames.item, active ? mobileHeaderClassNames.itemActive : null]
      .filter(Boolean)
      .join(' '),
});
