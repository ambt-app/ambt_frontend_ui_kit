import { unreadDividerClassNames } from './classNames';
import type { UnreadDividerView, UnreadDividerViewInput } from './model/types';

export const resolveUnreadDividerView = ({
  className,
}: UnreadDividerViewInput): UnreadDividerView => ({
  className: [unreadDividerClassNames.root, className].filter(Boolean).join(' '),
  lineClassName: unreadDividerClassNames.line,
  labelClassName: unreadDividerClassNames.label,
  role: 'separator',
});
