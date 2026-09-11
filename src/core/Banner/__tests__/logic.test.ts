import { describe, expect, it } from 'vitest';
import { bannerClassNames } from '../classNames';
import { resolveBannerView } from '../logic';

describe('resolveBannerView', () => {
  it('defaults to the info tone with icon, title and description', () => {
    const view = resolveBannerView({});

    expect(view.rootClassName).toBe(`${bannerClassNames.root} ${bannerClassNames.info}`);
    expect(view.showIcon).toBe(true);
    expect(view.showTitle).toBe(true);
    expect(view.showDescription).toBe(true);
    expect(view.showAction).toBe(false);
    expect(view.role).toBe('status');
  });

  it('reads danger out loud', () => {
    expect(resolveBannerView({ tone: 'danger' }).role).toBe('alert');
  });

  // Справочная плашка без статуса: читается вежливо, как info.
  it('applies the neutral tone and keeps it polite', () => {
    const view = resolveBannerView({ tone: 'neutral' });

    expect(view.rootClassName).toBe(`${bannerClassNames.root} ${bannerClassNames.neutral}`);
    expect(view.role).toBe('status');
  });

  it('applies the warning tone', () => {
    expect(resolveBannerView({ tone: 'warning' }).rootClassName).toContain(
      bannerClassNames.warning,
    );
  });

  it('hides the parts the consumer did not pass', () => {
    const view = resolveBannerView({ hasIcon: false, hasDescription: false, hasAction: true });

    expect(view.showIcon).toBe(false);
    expect(view.showDescription).toBe(false);
    expect(view.showAction).toBe(true);
  });
});
