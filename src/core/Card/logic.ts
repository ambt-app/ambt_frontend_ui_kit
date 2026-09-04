import { cardClassNames } from './classNames';
import type { CardView, CardViewInput } from './model/types';

export const resolveCardView = ({
  hasTitle = false,
  hasActions = false,
  hasContent = false,
  interactive = false,
  titleAs,
  className,
}: CardViewInput): CardView => ({
  className: [cardClassNames.root, interactive ? cardClassNames.interactive : null, className]
    .filter(Boolean)
    .join(' '),
  showHeader: hasTitle || hasActions,
  showTitle: hasTitle,
  showActions: hasActions,
  showContent: hasContent,
  titleTag: titleAs ?? 'p',
});
