import type { FC } from 'react';
import { resolveActionSheetItemView } from '../../core';
import type { ActionSheetItemProps } from './model/types';

export const ActionSheetItem: FC<ActionSheetItemProps> = ({
  tone = 'normal',
  disabled = false,
  icon,
  trailing,
  type = 'button',
  className,
  children,
  ...rest
}) => {
  const view = resolveActionSheetItemView({
    tone,
    disabled,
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
    >
      {view.showIcon ? <span className={view.iconClassName}>{icon}</span> : null}
      <span className={view.labelClassName}>{children}</span>
      {view.showTrailing ? <span className={view.trailingClassName}>{trailing}</span> : null}
    </button>
  );
};
