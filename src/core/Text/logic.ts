import { textClassNames } from './classNames';
import type { TextVariant, TextView, TextViewInput } from './model/types';

const variantClass: Record<TextVariant, string> = {
  'display-h1': textClassNames['display-h1'],
  'display-h2': textClassNames['display-h2'],
  'body-regular': textClassNames['body-regular'],
  'body-small': textClassNames['body-small'],
  'body-medium': textClassNames['body-medium'],
  'body-accent': textClassNames['body-accent'],
  'body-title-medium': textClassNames['body-title-medium'],
  'body-title-accent': textClassNames['body-title-accent'],
  'body-item-medium': textClassNames['body-item-medium'],
  'body-caption': textClassNames['body-caption'],
  'mono-label': textClassNames['mono-label'],
  'mono-small': textClassNames['mono-small'],
  'mono-caps': textClassNames['mono-caps'],
};

export const resolveTextView = ({
  variant = 'body-regular',
  as = 'p',
  className,
}: TextViewInput): TextView => ({
  className: [textClassNames.root, variantClass[variant], className].filter(Boolean).join(' '),
  tag: as,
});
