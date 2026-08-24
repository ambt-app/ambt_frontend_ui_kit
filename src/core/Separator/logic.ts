import { separatorClassNames } from './classNames';
import type { SeparatorView, SeparatorViewInput } from './model/types';

export const resolveSeparatorView = ({ className }: SeparatorViewInput): SeparatorView => ({
  className: [separatorClassNames.root, className].filter(Boolean).join(' '),
  lineClassName: separatorClassNames.line,
  role: 'separator',
  ariaOrientation: 'horizontal',
});
