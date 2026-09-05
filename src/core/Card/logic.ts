import { cardClassNames } from './classNames';
import type { CardView, CardViewInput } from './model/types';

export const resolveCardView = ({
  hasTitle = false,
  hasActions = false,
  hasContent = false,
  interactive = false,
  compact = false,
  titleAs,
  className,
}: CardViewInput): CardView => ({
  className: [
    cardClassNames.root,
    interactive ? cardClassNames.interactive : null,
    compact ? cardClassNames.compact : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  showHeader: hasTitle || hasActions,
  showTitle: hasTitle,
  showActions: hasActions,
  showContent: hasContent,
  titleTag: titleAs ?? 'p',
});
