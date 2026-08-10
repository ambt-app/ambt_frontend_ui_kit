import { describe, expect, it } from 'vitest';
import { toastClassNames } from '../classNames';
import { resolveToastView, resolveToastViewportView } from '../logic';

describe('resolveToastView', () => {
  it('defaults to info status role', () => {
    const view = resolveToastView({});

    expect(view.className).toBe(`${toastClassNames.root} ${toastClassNames.info}`);
    expect(view.role).toBe('status');
    expect(view.showDescription).toBe(false);
    expect(view.showExpandToggle).toBe(false);
    expect(view.expandLabelKey).toBe('expand');
  });

  it('uses alert role for error', () => {
    const view = resolveToastView({ type: 'error' });

    expect(view.role).toBe('alert');
    expect(view.className).toContain(toastClassNames.error);
  });

  it.each(['success', 'error', 'warning', 'info'] as const)('applies %s modifier', (type) => {
    const view = resolveToastView({ type });

    expect(view.className).toContain(toastClassNames[type]);
  });

  it('adds enter/exit/expanded modifiers and consumer className', () => {
    const view = resolveToastView({
      type: 'success',
      entering: true,
      exiting: true,
      expanded: true,
      hasDescription: true,
      showExpandToggle: true,
      className: 'extra',
    });

    expect(view.className).toBe(
      [
        toastClassNames.root,
        toastClassNames.success,
        toastClassNames.expanded,
        toastClassNames.enter,
        toastClassNames.exit,
        'extra',
      ].join(' '),
    );
    expect(view.showDescription).toBe(true);
    expect(view.showExpandToggle).toBe(true);
    expect(view.expandLabelKey).toBe('collapse');
  });
});

describe('resolveToastViewportView', () => {
  it('defaults to bottom-right', () => {
    const view = resolveToastViewportView({});

    expect(view.className).toBe(
      `${toastClassNames.viewport} ${toastClassNames.viewportBottomRight}`,
    );
  });

  it('appends consumer className', () => {
    const view = resolveToastViewportView({ className: 'host-toast' });

    expect(view.className).toContain('host-toast');
  });
});
