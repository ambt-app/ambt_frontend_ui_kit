import { describe, expect, it } from 'vitest';
import { notificationRowClassNames as c } from '../classNames';
import { resolveNotificationRowLead, resolveNotificationRowView } from '../logic';

describe('resolveNotificationRowView', () => {
  it('defaults to a read row with a plain quote', () => {
    const view = resolveNotificationRowView({});

    expect(view.className).toBe(c.root);
    expect(view.typeClassName).toBe(c.type);
    expect(view.quoteClassName).toBe(c.quote);
  });

  it('marks unread, colours the type and loosens a rich quote', () => {
    const view = resolveNotificationRowView({
      unread: true,
      type: 'bug',
      richQuote: true,
      className: 'x',
    });

    expect(view.className).toBe(`${c.root} ${c.unread} x`);
    expect(view.typeClassName).toBe(`${c.type} ${c.typeBug}`);
    expect(view.quoteClassName).toBe(`${c.quote} ${c.quoteRich}`);
  });
});

describe('resolveNotificationRowLead', () => {
  it.each<[boolean, boolean, string]>([
    [true, true, 'avatar'],
    [true, false, 'avatar'],
    // «Система · срок завтра» — значок продукта.
    [false, true, 'system'],
    // Незнакомый продукт (ADR-065, р. 10) — колокольчик.
    [false, false, 'unknown'],
  ])('avatar %s, product %s → %s', (hasAvatar, hasProductIcon, lead) => {
    expect(resolveNotificationRowLead({ hasAvatar, hasProductIcon })).toBe(lead);
  });
});
