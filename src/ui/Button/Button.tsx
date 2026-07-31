import type { FC, MouseEvent } from 'react';
import { Link } from 'react-router';
import type { ButtonProps } from './model/types';
import styles from './styles.module.scss';

const variantClass = {
  primary: styles.primary,
  secondary: styles.secondary,
  ghost: styles.ghost,
  error: styles.error,
} as const;

/**
 * Инвариант проверяем только в dev-сборке приложения-потребителя.
 * `import.meta.env` задаёт бандлер приложения, для библиотеки его нет, поэтому
 * читаем `process.env.NODE_ENV`: значение не инлайнится при сборке пакета и
 * подставляется бандлером потребителя. `typeof` — на случай окружения без `process`.
 */
const isDevBuild = (): boolean =>
  typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production';

export const Button: FC<ButtonProps> = ({
  type = 'button',
  children,
  onClick,
  className,
  disabled = false,
  loading = false,
  active,
  variant = 'primary',
  icon,
  iconPosition = 'left',
  iconOnly = false,
  to,
  'aria-label': ariaLabel,
  ...rest
}) => {
  if (isDevBuild() && iconOnly && children != null) {
    throw new Error('Button: iconOnly cannot be used together with children');
  }

  const isIconOnly = iconOnly || (Boolean(icon) && children == null);
  const isDisabled = disabled || loading;
  const showLabel = !isIconOnly && children != null;
  const showIcon = Boolean(icon) && !loading;
  const iconBefore = showIcon && (isIconOnly || iconPosition === 'left');
  const iconAfter = showIcon && !isIconOnly && iconPosition === 'right';

  const classNames = [
    styles.button,
    variantClass[variant],
    isIconOnly ? styles.iconOnly : null,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : null}
      {iconBefore ? <span className={styles.icon}>{icon}</span> : null}
      {showLabel ? <span className={styles.label}>{children}</span> : null}
      {iconAfter ? <span className={styles.icon}>{icon}</span> : null}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={classNames}
        aria-label={ariaLabel}
        aria-busy={loading || undefined}
        aria-current={active ? 'page' : undefined}
        aria-disabled={isDisabled || undefined}
        data-active={active ? 'true' : undefined}
        tabIndex={isDisabled ? -1 : undefined}
        onClick={(event) => {
          if (isDisabled) {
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
      className={classNames}
      onClick={onClick}
      disabled={isDisabled}
      data-active={active ? 'true' : undefined}
      aria-busy={loading || undefined}
      aria-pressed={active === undefined ? undefined : active}
      aria-label={ariaLabel}
    >
      {content}
    </button>
  );
};
