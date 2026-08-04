import { type FC, type ReactNode, useEffect } from 'react';
import { Link } from 'react-router';
import { mobileHeaderClassNames as cn, logoMarkDataUri, resolveMobileHeaderView } from '../../core';
import type { MobileHeaderProps, ReactMobileHeaderNavItem } from './model/types';

const DefaultLogo: FC = () => <img src={logoMarkDataUri} alt="" width={48} height={48} />;

const NavItem: FC<{ item: ReactMobileHeaderNavItem; className: string }> = ({
  item,
  className,
}) => {
  const content = (
    <>
      <span className={cn.itemLabel}>{item.label}</span>
      {item.active ? <span className={cn.itemDot} aria-hidden="true" /> : null}
    </>
  );

  if (item.to) {
    return (
      <Link to={item.to} className={className} aria-current={item.active ? 'page' : undefined}>
        {content}
      </Link>
    );
  }

  if (item.href) {
    return (
      <a href={item.href} className={className} aria-current={item.active ? 'page' : undefined}>
        {content}
      </a>
    );
  }

  return (
    <div className={className} aria-current={item.active ? 'page' : undefined}>
      {content}
    </div>
  );
};

type BarProps = {
  title: string;
  logoNode: ReactNode;
  showLogo: boolean;
  toggleIcon: ReactNode;
  toggleAriaExpanded: boolean;
  toggleAriaLabel: string;
  onToggle: () => void;
  /** Скрыть бар от a11y (дубль под overlay). */
  inert?: boolean;
};

const Bar: FC<BarProps> = ({
  title,
  logoNode,
  showLogo,
  toggleIcon,
  toggleAriaExpanded,
  toggleAriaLabel,
  onToggle,
  inert = false,
}) => (
  <div className={cn.bar} aria-hidden={inert || undefined}>
    <div className={cn.brand}>
      {showLogo ? <div className={cn.logo}>{logoNode}</div> : null}
      <p className={cn.title}>{title}</p>
    </div>
    <button
      type="button"
      className={cn.toggle}
      aria-expanded={inert ? undefined : toggleAriaExpanded}
      aria-label={inert ? undefined : toggleAriaLabel}
      tabIndex={inert ? -1 : undefined}
      onClick={onToggle}
    >
      {toggleIcon ? <span className={cn.toggleIcon}>{toggleIcon}</span> : null}
    </button>
  </div>
);

export const MobileHeader: FC<MobileHeaderProps> = ({
  open,
  onOpenChange,
  title = 'Ambit',
  logo,
  menuIcon,
  closeIcon,
  items = [],
  version,
  logoutLabel = 'Log Out',
  logoutIcon,
  onLogout,
  className,
  ...rest
}) => {
  const view = resolveMobileHeaderView({
    open,
    hasLogo: true,
    hasItems: items.length > 0,
    hasLogout: onLogout != null,
    hasVersion: Boolean(version),
    className,
  });

  // Блокируем скролл страницы, пока fullscreen-меню открыто.
  useEffect(() => {
    if (!open) {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const logoNode = logo ?? <DefaultLogo />;
  const toggleIcon = open ? closeIcon : menuIcon;
  const onToggle = () => onOpenChange(!open);

  const barProps = {
    title,
    logoNode,
    showLogo: view.showLogo,
    toggleIcon,
    toggleAriaExpanded: view.toggleAriaExpanded,
    toggleAriaLabel: view.toggleAriaLabel,
    onToggle,
  };

  return (
    <header {...rest} className={view.className}>
      <Bar {...barProps} inert={view.showOverlay} />
      {view.showOverlay ? (
        <div className={cn.overlay} role="dialog" aria-modal="true" aria-label="Navigation menu">
          <Bar {...barProps} />
          {view.showNav ? (
            <div className={cn.navShell}>
              <nav className={cn.nav} aria-label="Primary">
                {items.map((item) => (
                  <NavItem key={item.id} item={item} className={view.itemClassName(item.active)} />
                ))}
              </nav>
            </div>
          ) : null}
          {view.showLogout || view.showVersion ? (
            <div className={cn.footer}>
              {view.showLogout ? (
                <button type="button" className={cn.logout} onClick={onLogout}>
                  {logoutIcon ? <span className={cn.logoutIcon}>{logoutIcon}</span> : null}
                  {logoutLabel}
                </button>
              ) : null}
              {view.showVersion ? <p className={cn.version}>{version}</p> : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
};
