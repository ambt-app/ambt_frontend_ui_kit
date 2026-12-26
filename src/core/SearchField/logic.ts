import { searchFieldClassNames } from './classNames';
import type { SearchFieldView, SearchFieldViewInput } from './model/types';

export const resolveSearchFieldView = ({
  size = 'md',
  hasValue = false,
  clearable = false,
  disabled = false,
  className,
}: SearchFieldViewInput): SearchFieldView => ({
  rootClassName: [
    searchFieldClassNames.root,
    size === 'sm' ? searchFieldClassNames.sm : null,
    disabled ? searchFieldClassNames.disabled : null,
    className,
  ]
    .filter(Boolean)
    .join(' '),
  iconClassName: searchFieldClassNames.icon,
  controlClassName: searchFieldClassNames.control,
  clearClassName: searchFieldClassNames.clear,
  showClear: clearable && hasValue && !disabled,
  isDisabled: disabled,
});
