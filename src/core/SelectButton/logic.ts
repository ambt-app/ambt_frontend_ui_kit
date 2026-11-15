import { selectButtonClassNames } from './classNames';
import type { SelectButtonView, SelectButtonViewInput } from './model/types';

export const resolveSelectButtonView = ({
  size = 'default',
  active = false,
  expanded = false,
  hasPrefix = false,
  className,
}: SelectButtonViewInput): SelectButtonView => ({
  className: [
    selectButtonClassNames.root,
    size === 'small' ? selectButtonClassNames.small : null,
    active ? selectButtonClassNames.active : null,
    expanded ? selectButtonClassNames.expanded : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  prefixClassName: selectButtonClassNames.prefix,
  valueClassName: selectButtonClassNames.value,
  caretClassName: selectButtonClassNames.caret,
  showPrefix: hasPrefix,
  ariaExpanded: expanded,
});
