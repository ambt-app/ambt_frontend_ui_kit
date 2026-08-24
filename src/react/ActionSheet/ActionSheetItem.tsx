import type { FC } from 'react';
import { resolveActionSheetItemView } from '../../core/ActionSheet';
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
    hasIcon: icon != null,
    hasTrailing: trailing != null,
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
