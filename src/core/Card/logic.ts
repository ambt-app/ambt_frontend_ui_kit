import { cardClassNames } from './classNames';
import type { CardView, CardViewInput } from './model/types';

export const resolveCardView = ({
  hasTitle = false,
  hasContent = false,
  className,
}: CardViewInput): CardView => ({
  className: [cardClassNames.root, className].filter(Boolean).join(' '),
  showTitle: hasTitle,
  showContent: hasContent,
});
