import type { FC } from 'react';
import { resolvePopupItemView } from '../../core/Popup';
import type { PopupItemProps } from './model/types';

/** Пункт — `<button>`, а не `<div>`: клавиатура и `disabled` достаются бесплатно. */
export const PopupItem: FC<PopupItemProps> = ({
  type = 'button',
  tone = 'normal',
  disabled = false,
  icon,
  dot = false,
  counter,
  keyLabel,
  trailing,
  className,
  children,
  ...rest
}) => {
  const view = resolvePopupItemView({
    tone,
    disabled,
    hasIcon: Boolean(icon),
    hasDot: dot,
    // Счётчик «0» — валидное значение, поэтому проверка на null, а не на falsy.
    hasCounter: counter != null,
    hasKey: Boolean(keyLabel),
    hasTrailing: Boolean(trailing),
    className,
  });

  return (
    <button
      type={type}
      {...rest}
      className={view.className}
      role={view.role}
      disabled={view.disabled}
    >
      {view.showIcon ? <span className={view.iconClassName}>{icon}</span> : null}
      {view.showDot ? <span className={view.dotClassName} /> : null}
      <span className={view.labelClassName}>{children}</span>
      {view.showCounter ? <span className={view.counterClassName}>{counter}</span> : null}
      {view.showKey ? <span className={view.keyClassName}>{keyLabel}</span> : null}
      {view.showTrailing ? <span className={view.trailingClassName}>{trailing}</span> : null}
    </button>
  );
};
