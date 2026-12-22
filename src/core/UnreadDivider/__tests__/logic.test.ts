import { describe, expect, it } from 'vitest';
import { unreadDividerClassNames } from '../classNames';
import { resolveUnreadDividerView } from '../logic';

describe('resolveUnreadDividerView', () => {
  it('is a separator with its own line and label classes', () => {
    const view = resolveUnreadDividerView({});

    expect(view.role).toBe('separator');
    expect(view.className).toBe(unreadDividerClassNames.root);
    expect(view.lineClassName).toBe(unreadDividerClassNames.line);
    expect(view.labelClassName).toBe(unreadDividerClassNames.label);
  });

  it('appends the consumer className last', () => {
    expect(resolveUnreadDividerView({ className: 'feed-new' }).className).toBe(
      `${unreadDividerClassNames.root} feed-new`,
    );
  });
});
