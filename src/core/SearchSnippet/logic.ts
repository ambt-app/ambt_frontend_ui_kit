import { searchSnippetClassNames } from './classNames';
import type { SearchSnippetView, SearchSnippetViewInput } from './model/types';

export const resolveSearchSnippetView = ({
  size = 'md',
  className,
}: SearchSnippetViewInput): SearchSnippetView => ({
  rootClassName: [
    searchSnippetClassNames.root,
    size === 'sm' ? searchSnippetClassNames.sm : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  hitClassName: searchSnippetClassNames.hit,
});
