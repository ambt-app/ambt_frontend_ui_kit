import type { FC, PropsWithChildren } from 'react';
import { cardClassNames, resolveCardView } from '../../core';
import type { CardProps } from './model/types';

export const Card: FC<PropsWithChildren<CardProps>> = ({ title, children, className, ...rest }) => {
  const view = resolveCardView({
    // `false` — типичный результат `{cond && node}`: блок title не нужен.
    hasTitle: title != null && title !== false,
    hasContent: children != null && children !== false,
    className,
  });

  return (
    <div {...rest} className={view.className}>
      {view.showTitle ? <p className={cardClassNames.title}>{title}</p> : null}
      {view.showContent ? <div className={cardClassNames.content}>{children}</div> : null}
    </div>
  );
};
