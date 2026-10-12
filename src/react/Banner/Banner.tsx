import type { FC } from 'react';
import { resolveBannerView } from '../../core';
import type { BannerProps } from './model/types';

export const Banner: FC<BannerProps> = ({
  tone = 'info',
  attention = false,
  title,
  description,
  icon,
  action,
  className,
  ...rest
}) => {
  const view = resolveBannerView({
    tone,
    attention,
    hasIcon: Boolean(icon),
    hasTitle: Boolean(title),
    hasDescription: Boolean(description),
    hasAction: Boolean(action),
    className,
  });

  return (
    <div {...rest} className={view.rootClassName} role={view.role}>
      {view.showIcon ? <span className={view.iconClassName}>{icon}</span> : null}

      <div className={view.copyClassName}>
        {view.showTitle ? <p className={view.titleClassName}>{title}</p> : null}
        {view.showDescription ? <p className={view.descriptionClassName}>{description}</p> : null}
      </div>

      {view.showAction ? <div className={view.actionClassName}>{action}</div> : null}
    </div>
  );
};
