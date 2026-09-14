import type { FC, PropsWithChildren } from 'react';
import { cardClassNames, resolveCardView } from '../../core';
import type { CardProps } from './model/types';

export const Card: FC<PropsWithChildren<CardProps>> = ({
  title,
  titleAs,
  actions,
  interactive = false,
  compact = false,
  actionsOnHover = false,
  actionsActive = false,
  children,
  className,
  ...rest
}) => {
  const view = resolveCardView({
    // `false` — типичный результат `{cond && node}`: блок title не нужен.
    hasTitle: title != null && title !== false,
    hasActions: actions != null && actions !== false,
    hasContent: children != null && children !== false,
    interactive,
    compact,
    actionsOnHover,
    actionsActive,
    titleAs,
    className,
  });
  const TitleTag = view.titleTag;

  return (
    <div {...rest} className={view.className}>
      {view.showHeader ? (
        <div className={cardClassNames.header}>
          {view.showTitle ? <TitleTag className={cardClassNames.title}>{title}</TitleTag> : null}
          {view.showActions ? <div className={cardClassNames.actions}>{actions}</div> : null}
        </div>
      ) : null}
      {view.showContent ? <div className={cardClassNames.content}>{children}</div> : null}
    </div>
  );
};
