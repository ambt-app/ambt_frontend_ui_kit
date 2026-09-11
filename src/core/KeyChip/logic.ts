import { keyChipClassNames } from './classNames';
import type { KeyChipSize, KeyChipVariant, KeyChipView, KeyChipViewInput } from './model/types';

const variantClass: Record<KeyChipVariant, string> = {
  bordered: keyChipClassNames.bordered,
  plain: keyChipClassNames.plain,
};

const sizeClass: Record<KeyChipSize, string> = {
  12.5: keyChipClassNames.size125,
  11.5: keyChipClassNames.size115,
  11: keyChipClassNames.size11,
};

export const resolveKeyChipView = ({
  variant = 'bordered',
  size = 11.5,
  className,
}: KeyChipViewInput): KeyChipView => ({
  className: [keyChipClassNames.root, variantClass[variant], sizeClass[size], className]
    .filter(Boolean)
    .join(' '),
});
