import { describe, expect, it } from 'vitest';
import { mobileHeaderClassNames } from '../classNames';
import { resolveMobileHeaderView } from '../logic';

describe('resolveMobileHeaderView', () => {
  it('defaults to the closed root class without overlay', () => {
    const view = resolveMobileHeaderView({});

    expect(view.className).toBe(mobileHeaderClassNames.root);
    expect(view.showOverlay).toBe(false);
    expect(view.toggleAriaExpanded).toBe(false);
    expect(view.toggleAriaLabel).toBe('Open menu');
    expect(view.showLogo).toBe(true);
    expect(view.showNav).toBe(false);
    expect(view.showLogout).toBe(false);
    expect(view.showVersion).toBe(false);
  });

  it('appends the consumer className last', () => {
    const view = resolveMobileHeaderView({ className: 'app-header' });

    expect(view.className).toBe(`${mobileHeaderClassNames.root} app-header`);
  });

  it('marks open state and swaps toggle aria', () => {
    const view = resolveMobileHeaderView({ open: true });

    expect(view.className).toBe(`${mobileHeaderClassNames.root} ${mobileHeaderClassNames.open}`);
    expect(view.showOverlay).toBe(true);
    expect(view.toggleAriaExpanded).toBe(true);
    expect(view.toggleAriaLabel).toBe('Close menu');
  });

  it('appends stuck modifier when sticky bar is stuck', () => {
    const view = resolveMobileHeaderView({ stuck: true });

    expect(view.className).toBe(`${mobileHeaderClassNames.root} ${mobileHeaderClassNames.stuck}`);
  });

  it('shows nav, logout and version when present', () => {
    const view = resolveMobileHeaderView({
      hasItems: true,
      hasLogout: true,
      hasVersion: true,
    });

    expect(view.showNav).toBe(true);
    expect(view.showLogout).toBe(true);
    expect(view.showVersion).toBe(true);
  });

  it('builds item class with active modifier', () => {
    const view = resolveMobileHeaderView({});

    expect(view.itemClassName()).toBe(mobileHeaderClassNames.item);
    expect(view.itemClassName(true)).toBe(
      `${mobileHeaderClassNames.item} ${mobileHeaderClassNames.itemActive}`,
    );
  });

  it('hides logo when hasLogo is false', () => {
    const view = resolveMobileHeaderView({ hasLogo: false });

    expect(view.showLogo).toBe(false);
  });
});
