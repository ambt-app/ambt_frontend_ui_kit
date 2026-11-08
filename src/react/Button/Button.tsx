import type { FC, MouseEvent } from 'react';
import { Link } from 'react-router';
import { assertButtonProps, buttonClassNames, resolveButtonView } from '../../core';
import type { ButtonProps } from './model/types';

export const Button: FC<ButtonProps> = ({
  type = 'button',
  children,
  onClick,
  className,
  disabled = false,
  loading = false,
  active,
  variant = 'primary',
  tone,
  dashed = false,
  size = 'normal',
  icon,
  iconPosition = 'left',
  iconOnly = false,
  iconSize,
  to,
  'aria-label': ariaLabel,
  ...rest
}) => {
  const input = {
    variant,
    tone,
    dashed,
    size,
    iconPosition,
    iconOnly,
    iconSize,
    hasIcon: Boolean(icon),
    hasChildren: children != null,
    loading,
    disabled,
    active,
    className,
  };

  assertButtonProps(input);
  const view = resolveButtonView(input);

  const content = (
    <>
      {view.showSpinner ? <span className={buttonClassNames.spinner} aria-hidden="true" /> : null}
      {view.iconBefore ? <span className={buttonClassNames.icon}>{icon}</span> : null}
      {view.showLabel ? <span className={buttonClassNames.label}>{children}</span> : null}
      {view.iconAfter ? <span className={buttonClassNames.icon}>{icon}</span> : null}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={view.className}
        aria-label={ariaLabel}
        aria-busy={view.ariaBusy}
        aria-current={view.ariaCurrent}
        aria-disabled={view.ariaDisabled}
        data-active={view.dataActive}
        tabIndex={view.linkTabIndex}
        onClick={(event) => {
          if (view.isDisabled) {
            event.preventDefault();
            return;
          }
          onClick?.(event as unknown as MouseEvent<HTMLButtonElement>);
        }}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      {...rest}
      className={view.className}
      onClick={onClick}
      disabled={view.isDisabled}
      data-active={view.dataActive}
      aria-busy={view.ariaBusy}
      // `active` задаёт нажатость сам; без него `aria-pressed` потребителя
      // остаётся — иначе `undefined` после `rest` затирал бы его.
      aria-pressed={view.ariaPressed ?? rest['aria-pressed']}
      aria-label={ariaLabel}
    >
      {content}
    </button>
  );
};
