import { describe, expect, it } from 'vitest';
import { buttonClassNames } from '../classNames';
import { assertButtonProps, resolveButtonView } from '../logic';
import type { ButtonTone } from '../model/types';

describe('resolveButtonView — link', () => {
  it('renders the link variant in the accent tone by default', () => {
    expect(resolveButtonView({ variant: 'link' }).className).toBe(
      `${buttonClassNames.root} ${buttonClassNames.link} ${buttonClassNames.toneAccent} ${buttonClassNames.normal}`,
    );
  });

  it.each<[ButtonTone, string]>([
    ['accent', buttonClassNames.toneAccent],
    ['muted', buttonClassNames.toneMuted],
    ['danger', buttonClassNames.toneDanger],
  ])('applies the %s tone to a link', (tone, expected) => {
    expect(resolveButtonView({ variant: 'link', tone }).className).toContain(expected);
  });

  // Краску заливных задаёт вариант: класс тона там был бы вторым писателем
  // цвета.
  it('ignores the tone on a filled variant', () => {
    expect(resolveButtonView({ variant: 'primary', tone: 'danger' }).className).toBe(
      `${buttonClassNames.root} ${buttonClassNames.primary} ${buttonClassNames.normal}`,
    );
  });
});

describe('resolveButtonView — secondary tone', () => {
  // Умолчание равно прежнему виду рамочной кнопки: до появления оси её текст
  // был `--sub`, и другой дефолт перекрасил бы разом все кнопки всех продуктов.
  it('renders the secondary variant in the muted tone by default', () => {
    expect(resolveButtonView({ variant: 'secondary' }).className).toBe(
      `${buttonClassNames.root} ${buttonClassNames.secondary} ${buttonClassNames.toneMuted} ${buttonClassNames.normal}`,
    );
  });

  it.each<[ButtonTone, string]>([
    ['default', buttonClassNames.toneDefault],
    ['accent', buttonClassNames.toneAccent],
    ['muted', buttonClassNames.toneMuted],
    ['danger', buttonClassNames.toneDanger],
  ])('applies the %s tone to a secondary button', (tone, expected) => {
    expect(resolveButtonView({ variant: 'secondary', tone }).className).toContain(expected);
  });

  // У ссылки умолчание своё и прежнее — акцентное.
  it('keeps the accent default for a link', () => {
    expect(resolveButtonView({ variant: 'link' }).className).toContain(buttonClassNames.toneAccent);
  });
});

describe('resolveButtonView — dashed', () => {
  it('draws a dashed frame on a secondary button', () => {
    expect(resolveButtonView({ variant: 'secondary', dashed: true }).className).toBe(
      `${buttonClassNames.root} ${buttonClassNames.secondary} ${buttonClassNames.toneMuted} ${buttonClassNames.dashed} ${buttonClassNames.normal}`,
    );
  });

  // У заливных пунктира в прототипе нет ни одного вхождения.
  // «Показать ещё» панели уведомлений (NF-11.13) — ссылка в пунктирной рамке.
  it('draws a dashed frame on a link button', () => {
    expect(resolveButtonView({ variant: 'link', dashed: true }).className).toBe(
      `${buttonClassNames.root} ${buttonClassNames.link} ${buttonClassNames.toneAccent} ${buttonClassNames.dashed} ${buttonClassNames.normal}`,
    );
  });

  it.each(['primary', 'ghost', 'error'] as const)(
    'ignores the dashed flag on the %s variant',
    (variant) => {
      expect(resolveButtonView({ variant, dashed: true }).className).not.toContain(
        buttonClassNames.dashed,
      );
    },
  );
});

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
    expect(resolveButtonView({ size: 'compact' }).className).toContain(buttonClassNames.compact);
    expect(resolveButtonView({ size: 'touch' }).className).toContain(buttonClassNames.touch);
    expect(resolveButtonView({ size: 'composer' }).className).toContain(buttonClassNames.composer);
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

/** Размер значка отдельно от размера кнопки (K-49, X-TW.2, X-TW.3). */
describe('resolveButtonView — iconSize', () => {
  it.each([
    [13, buttonClassNames.iconSize13],
    [15, buttonClassNames.iconSize15],
  ] as const)('%s → %s', (iconSize, className) => {
    const view = resolveButtonView({ iconOnly: true, hasIcon: true, size: 'small', iconSize });
    expect(view.className.split(' ')).toContain(className);
  });

  it('keeps the icon of the button size without it', () => {
    const view = resolveButtonView({ iconOnly: true, hasIcon: true, size: 'large' });
    expect(view.className).not.toMatch(/ambt-button--icon-1[35]/);
  });
});
