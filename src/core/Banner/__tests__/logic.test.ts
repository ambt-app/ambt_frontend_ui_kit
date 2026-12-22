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

  // K-26: плашка над страницей вики; рамка --warn — только у неё.
  it('applies the notice tone and its attention border only to it', () => {
    expect(resolveBannerView({ tone: 'notice' }).rootClassName).toBe(
      `${bannerClassNames.root} ${bannerClassNames.notice}`,
    );
    expect(resolveBannerView({ tone: 'notice', attention: true }).rootClassName).toBe(
      `${bannerClassNames.root} ${bannerClassNames.notice} ${bannerClassNames.attention}`,
    );
    expect(resolveBannerView({ tone: 'neutral', attention: true }).rootClassName).not.toContain(
      bannerClassNames.attention,
    );
    expect(resolveBannerView({ tone: 'notice', attention: true }).role).toBe('status');
  });

  // ADR-105, решение 3: плашка новых сообщений читается вежливо, без «срочно».
  it('applies the unread tone politely, without the attention border', () => {
    expect(resolveBannerView({ tone: 'unread' }).rootClassName).toBe(
      `${bannerClassNames.root} ${bannerClassNames.unread}`,
    );
    expect(resolveBannerView({ tone: 'unread', attention: true }).rootClassName).not.toContain(
      bannerClassNames.attention,
    );
    expect(resolveBannerView({ tone: 'unread' }).role).toBe('status');
  });
});
