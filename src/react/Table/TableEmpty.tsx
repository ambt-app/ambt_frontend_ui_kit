import { DocumentIcon } from '@ambt-app/icons/react';
import type { FC, ReactNode } from 'react';
import { resolveTableEmptyView } from '../../core';
import type { TableEmptyProps } from './model/types';

/** Дефолтная иконка empty — Document из Figma Table Empty (665:2518). */
const DefaultEmptyIcon = <DocumentIcon width={48} height={48} aria-hidden />;

/** `null` / `false` скрывают иконку; иначе — кастом или DocumentIcon. */
const resolveEmptyIcon = (icon: ReactNode | undefined): ReactNode => {
  if (icon === null || icon === false) {
    return null;
  }
  return icon ?? DefaultEmptyIcon;
};

export const TableEmpty: FC<TableEmptyProps> = ({
  icon,
  title,
  description,
  className,
  children,
  ...rest
}) => {
  const resolvedIcon = resolveEmptyIcon(icon);
  const view = resolveTableEmptyView({
    hasIcon: resolvedIcon != null,
    title,
    description,
    className,
  });

  return (
    <div {...rest} className={view.className}>
      {view.showIcon ? <div className={view.iconClassName}>{resolvedIcon}</div> : null}
      <p className={view.titleClassName}>{view.title}</p>
      <p className={view.descriptionClassName}>{view.description}</p>
      {children}
    </div>
  );
};
