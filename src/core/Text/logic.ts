import { textClassNames } from './classNames';
import type { TextVariant, TextView, TextViewInput } from './model/types';

const variantClass: Record<TextVariant, string> = {
  'heading-h1': textClassNames['heading-h1'],
  'heading-h2': textClassNames['heading-h2'],
  'heading-h3': textClassNames['heading-h3'],
  'heading-display': textClassNames['heading-display'],
  'subtitle-bold': textClassNames['subtitle-bold'],
  subtitle: textClassNames.subtitle,
  'subtitle-medium': textClassNames['subtitle-medium'],
  'body-large': textClassNames['body-large'],
  'body-large-medium': textClassNames['body-large-medium'],
  'body-regular': textClassNames['body-regular'],
  'body-medium': textClassNames['body-medium'],
  'body-small': textClassNames['body-small'],
  caption: textClassNames.caption,
  'label-medium': textClassNames['label-medium'],
  'label-regular': textClassNames['label-regular'],
  'label-small': textClassNames['label-small'],
  link: textClassNames.link,
  'link-small': textClassNames['link-small'],
  nav: textClassNames.nav,
  button: textClassNames.button,
  badge: textClassNames.badge,
  'mono-key': textClassNames['mono-key'],
  'mono-key-small': textClassNames['mono-key-small'],
};

export const resolveTextView = ({
  variant = 'body-regular',
  as = 'p',
  className,
}: TextViewInput): TextView => ({
  className: [textClassNames.root, variantClass[variant], className].filter(Boolean).join(' '),
  tag: as,
});
