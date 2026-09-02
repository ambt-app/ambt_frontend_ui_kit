import { describe, expect, it } from 'vitest';
import { buttonClassNames } from '../classNames';
import { assertButtonProps, resolveButtonView } from '../logic';

describe('resolveButtonView', () => {
  it('defaults to the primary variant and normal size', () => {
    const view = resolveButtonView({});

    expect(view.className).toBe(
      `${buttonClassNames.root} ${buttonClassNames.primary} ${buttonClassNames.normal}`,
    );
    expect(view.isIconOnly).toBe(false);
    expect(view.isDisabled).toBe(false);
  });

  it('applies the size modifier', () => {
    expect(resolveButtonView({ size: 'small' }).className).toContain(buttonClassNames.small);
    expect(resolveButtonView({ size: 'large' }).className).toContain(buttonClassNames.large);
  });

  it('appends the consumer className last', () => {
    const view = resolveButtonView({ variant: 'ghost', className: 'sidebar-button' });

    expect(view.className).toBe(
      `${buttonClassNames.root} ${buttonClassNames.ghost} ${buttonClassNames.normal} sidebar-button`,
    );
  });

  it('infers icon-only when an icon comes without children', () => {
    const view = resolveButtonView({ hasIcon: true });

    expect(view.isIconOnly).toBe(true);
    expect(view.className).toContain(buttonClassNames.iconOnly);
    expect(view.iconBefore).toBe(true);
    expect(view.showLabel).toBe(false);
  });

  it('puts the icon after the label when iconPosition is right', () => {
    const view = resolveButtonView({ hasIcon: true, hasChildren: true, iconPosition: 'right' });

    expect(view.iconAfter).toBe(true);
    expect(view.iconBefore).toBe(false);
    expect(view.showLabel).toBe(true);
  });

  // Загрузка не должна менять размеров: иконка и подпись остаются в потоке,
  // спиннер встаёт над ними — иначе кнопка на время запроса теряет их ширину.
  it('keeps the icon and the label in place while loading', () => {
    const view = resolveButtonView({ hasIcon: true, hasChildren: true, loading: true });

    expect(view.showSpinner).toBe(true);
    expect(view.iconBefore).toBe(true);
    expect(view.showLabel).toBe(true);
    expect(view.className).toContain(buttonClassNames.loading);
    expect(view.isDisabled).toBe(true);
    expect(view.ariaBusy).toBe(true);
  });

  it('keeps aria-pressed undefined until active is passed', () => {
    expect(resolveButtonView({}).ariaPressed).toBeUndefined();
    expect(resolveButtonView({ active: false }).ariaPressed).toBe(false);
    expect(resolveButtonView({ active: true }).ariaPressed).toBe(true);
  });

  it('marks an active control as the current page and disabled ones as untabbable', () => {
    expect(resolveButtonView({ active: true }).ariaCurrent).toBe('page');
    expect(resolveButtonView({ active: true }).dataActive).toBe('true');
    expect(resolveButtonView({ disabled: true }).linkTabIndex).toBe(-1);
    expect(resolveButtonView({ disabled: true }).ariaDisabled).toBe(true);
  });
});

describe('assertButtonProps', () => {
  it('rejects iconOnly with children', () => {
    expect(() => assertButtonProps({ iconOnly: true, hasChildren: true })).toThrow(
      'Button: iconOnly cannot be used together with children',
    );
  });

  it('allows iconOnly without children', () => {
    expect(() => assertButtonProps({ iconOnly: true, hasIcon: true })).not.toThrow();
  });
});
