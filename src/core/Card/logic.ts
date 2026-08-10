import { cardClassNames } from './classNames';
import type { CardView, CardViewInput } from './model/types';

export const resolveCardView = ({
  hasTitle = false,
  hasActions = false,
  hasContent = false,
  titleAs,
  className,
}: CardViewInput): CardView => ({
  className: [cardClassNames.root, className].filter(Boolean).join(' '),
  showHeader: hasTitle || hasActions,
  showTitle: hasTitle,
  showActions: hasActions,
  showContent: hasContent,
  titleTag: titleAs ?? 'p',
});
