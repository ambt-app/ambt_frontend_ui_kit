import type { FC, MouseEvent } from 'react';
import { resolvePopupItemView } from '../../core';
import type { PopupItemProps } from './model/types';

/**
 * Щелчок по пункту, выключенному без потери фокуса. Enter и пробел на кнопке
 * рождают тот же `click`, так что гасится и выбор с клавиатуры. `preventDefault`
 * — договорённость кита «обработано» (1674fde): меню по нему не закрывается, а
 * кнопка формы не отправляет форму.
 */
const preventActivation = (event: MouseEvent<HTMLButtonElement>): void => {
  event.preventDefault();
};

/** Пункт — `<button>`, а не `<div>`: клавиатура и `disabled` достаются бесплатно. */
export const PopupItem: FC<PopupItemProps> = ({
  type = 'button',
  tone = 'normal',
  disabled = false,
  focusableWhenDisabled = false,
  icon,
  dot = false,
  counter,
  keyLabel,
  trailing,
  className,
  children,
  onClick,
  ...rest
}) => {
  const view = resolvePopupItemView({
    tone,
    disabled,
    focusableWhenDisabled,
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
      aria-disabled={view.ariaDisabled ?? rest['aria-disabled']}
      // Обработчик потребителя у пункта, выключенного без потери фокуса, не
      // зовётся: нативный `disabled` не пропустил бы щелчок вовсе.
      onClick={view.ariaDisabled ? preventActivation : onClick}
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
