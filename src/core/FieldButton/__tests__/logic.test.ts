import { describe, expect, it } from 'vitest';
import { fieldButtonClassNames } from '../classNames';
import { resolveFieldButtonView } from '../logic';

describe('resolveFieldButtonView', () => {
  it('defaults to a closed normal-tone button that opens a dialog', () => {
    const view = resolveFieldButtonView({});

    expect(view.className).toBe(`${fieldButtonClassNames.root} ${fieldButtonClassNames.normal}`);
    expect(view.isButton).toBe(true);
    expect(view.showCaret).toBe(true);
    expect(view.ariaExpanded).toBe(false);
    expect(view.ariaHaspopup).toBe('dialog');
  });

  it.each([
    ['muted', fieldButtonClassNames.muted],
    ['danger', fieldButtonClassNames.danger],
    ['warning', fieldButtonClassNames.warning],
  ] as const)('applies the %s tone', (tone, expected) => {
    const { className } = resolveFieldButtonView({ tone });

    expect(className).toContain(expected);
    expect(className).not.toContain(fieldButtonClassNames.normal);
  });

  it('applies the mono value', () => {
    expect(resolveFieldButtonView({ mono: true }).className).toContain(fieldButtonClassNames.mono);
  });

  it('marks the open popover with the class and aria-expanded', () => {
    const view = resolveFieldButtonView({ expanded: true });

    expect(view.className).toContain(fieldButtonClassNames.expanded);
    expect(view.ariaExpanded).toBe(true);
  });

  it('passes the popup kind through', () => {
    expect(resolveFieldButtonView({ haspopup: 'listbox' }).ariaHaspopup).toBe('listbox');
  });

  // Архивная задача: статичный div без каретки, и раскрывать ему нечего.
  it('renders read-only as a static tile without caret or popup semantics', () => {
    const view = resolveFieldButtonView({ readOnly: true, expanded: true });

    expect(view.isButton).toBe(false);
    expect(view.showCaret).toBe(false);
    expect(view.ariaExpanded).toBeUndefined();
    expect(view.ariaHaspopup).toBeUndefined();
    expect(view.className).toContain(fieldButtonClassNames.readOnly);
    expect(view.className).not.toContain(fieldButtonClassNames.expanded);
  });

  it('appends the consumer className last', () => {
    expect(resolveFieldButtonView({ className: 'task-prop' }).className.endsWith('task-prop')).toBe(
      true,
    );
  });
});
