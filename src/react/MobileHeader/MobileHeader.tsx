import { CloseIcon, LogOutIcon, MarkIcon, MenuIcon } from '@ambt-app/icons/react';
import { type FC, type ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { mobileHeaderClassNames as cn, resolveMobileHeaderView } from '../../core';
import type { MobileHeaderProps, ReactMobileHeaderNavItem } from './model/types';

const DefaultLogo: FC = () => <MarkIcon width={48} height={48} />;

/** Имя exit-keyframe — фильтруем bubbled animationend от детей. */
const OVERLAY_EXIT_ANIMATION = 'ambt-mh-fade-out';

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isOverlayExitAnimation = (animationName: string): boolean =>
  animationName.split(',').some((name) => name.trim() === OVERLAY_EXIT_ANIMATION);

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
  // Delayed unmount: overlay остаётся в DOM на время exit-fade.
  const [mounted, setMounted] = useState(open);
  const [exiting, setExiting] = useState(false);
  const [stuck, setStuck] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const stickySentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setExiting(false);
      return;
    }

    if (!mounted) {
      return;
    }

    // Без анимации — сразу снимаем overlay (animationend не придёт).
    if (prefersReducedMotion()) {
      setMounted(false);
      setExiting(false);
      return;
    }

    setExiting(true);
  }, [open, mounted]);

  // Native listener: React onAnimationEnd в jsdom не доставляется.
  useEffect(() => {
    if (!exiting) {
      return;
    }
    const node = overlayRef.current;
    if (!node) {
      return;
    }

    const onEnd = (event: globalThis.AnimationEvent) => {
      // Игнорируем bubbled animationend от дочерних enter-keyframes.
      if (event.target !== node) {
        return;
      }
      // На exit у overlay только fade-out; пустой animationName — jsdom/тесты.
      if (event.animationName && !isOverlayExitAnimation(event.animationName)) {
        return;
      }
      setMounted(false);
      setExiting(false);
    };

    node.addEventListener('animationend', onEnd);
    return () => {
      node.removeEventListener('animationend', onEnd);
    };
  }, [exiting]);

  // Тень (--stuck) только когда sticky-бар реально прилип.
  useEffect(() => {
    const sentinel = stickySentinelRef.current;
    if (!sentinel || typeof IntersectionObserver !== 'function') {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setStuck(entry != null && !entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, []);

  const view = resolveMobileHeaderView({
    open: mounted,
    stuck,
    hasLogo: true,
    hasItems: items.length > 0,
    hasLogout: onLogout != null,
    hasVersion: Boolean(version),
    className,
  });

  // Блокируем скролл страницы, пока overlay смонтирован (включая exit).
  useEffect(() => {
    if (!mounted) {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mounted]);

  const logoNode = logo ?? <DefaultLogo />;
  const resolvedMenuIcon = menuIcon ?? <MenuIcon />;
  const resolvedCloseIcon = closeIcon ?? <CloseIcon />;
  const resolvedLogoutIcon = logoutIcon ?? <LogOutIcon />;
  const onToggle = () => onOpenChange(!open);

  // In-flow всегда menu: при transparent overlay-bg иначе hamburger мгновенно сменится на X.
  // Close только в overlay-баре (fade-in по Figma Close Button).
  const sharedBarProps = {
    title,
    logoNode,
    showLogo: view.showLogo,
    toggleAriaExpanded: view.toggleAriaExpanded,
    toggleAriaLabel: view.toggleAriaLabel,
    onToggle,
  };

  const overlayClassName = [cn.overlay, exiting ? cn.overlayExit : cn.overlayEnter]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cn.shell}>
      <div ref={stickySentinelRef} className={cn.stickySentinel} aria-hidden="true" />
      <header {...rest} className={view.className}>
        <Bar {...sharedBarProps} toggleIcon={resolvedMenuIcon} inert={mounted} />
        {mounted ? (
          <div
            ref={overlayRef}
            className={overlayClassName}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <Bar {...sharedBarProps} toggleIcon={resolvedCloseIcon} />
            {view.showNav ? (
              <div className={cn.navShell}>
                <nav className={cn.nav} aria-label="Primary">
                  {items.map((item) => (
                    <NavItem
                      key={item.id}
                      item={item}
                      className={view.itemClassName(item.active)}
                    />
                  ))}
                </nav>
              </div>
            ) : null}
            {view.showLogout || view.showVersion ? (
              <div className={cn.footer}>
                {view.showLogout ? (
                  <button type="button" className={cn.logout} onClick={onLogout}>
                    <span className={cn.logoutIcon}>{resolvedLogoutIcon}</span>
                    {logoutLabel}
                  </button>
                ) : null}
                {view.showVersion ? <p className={cn.version}>{version}</p> : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </header>
    </div>
  );
};
