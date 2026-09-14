import type { FC, MouseEvent } from 'react';
import { resolveActionSheetItemView } from '../../core';
import type { ActionSheetItemProps } from './model/types';

/**
 * Щелчок по пункту, выключенному без потери фокуса: Enter и пробел рождают тот
 * же `click`. `preventDefault` — «обработано» (1674fde), как у `PopupItem`.
 */
const preventActivation = (event: MouseEvent<HTMLButtonElement>): void => {
  event.preventDefault();
};

export const ActionSheetItem: FC<ActionSheetItemProps> = ({
  tone = 'normal',
  disabled = false,
  focusableWhenDisabled = false,
  icon,
  trailing,
  type = 'button',
  className,
  children,
  onClick,
  ...rest
}) => {
  const view = resolveActionSheetItemView({
    tone,
    disabled,
    focusableWhenDisabled,
    // `Boolean`, а не `!= null`: у `icon={canEdit && <Icon />}` при `canEdit === false`
    // проп равен `false`, и колонка 20px с зазором 14 всё равно резервировалась бы
    // под пустой узел. Так же считает PopupItem.
    hasIcon: Boolean(icon),
    hasTrailing: Boolean(trailing),
    className,
  });

  return (
    <button
      {...rest}
      type={type}
      className={view.className}
      role={view.role}
      disabled={view.disabled}
      aria-disabled={view.ariaDisabled ?? rest['aria-disabled']}
      // Обработчик потребителя у пункта, выключенного без потери фокуса, не
      // зовётся: нативный `disabled` не пропустил бы щелчок вовсе.
      onClick={view.ariaDisabled ? preventActivation : onClick}
    >
      {view.showIcon ? <span className={view.iconClassName}>{icon}</span> : null}
      <span className={view.labelClassName}>{children}</span>
      {view.showTrailing ? <span className={view.trailingClassName}>{trailing}</span> : null}
    </button>
  );
};
