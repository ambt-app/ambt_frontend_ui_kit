import { describe, expect, it } from 'vitest';
import { textClassNames } from '../classNames';
import { resolveTextView } from '../logic';
import type { TextTag, TextVariant } from '../model/types';

const variants: TextVariant[] = [
  'heading-h1',
  'heading-h2',
  'heading-h3',
  'heading-display',
  'subtitle-bold',
  'subtitle',
  'subtitle-medium',
  'body-large',
  'body-large-medium',
  'body-regular',
  'body-medium',
  'body-small',
  'caption',
  'label-medium',
  'label-regular',
  'label-small',
  'link',
  'link-small',
  'nav',
  'button',
  'badge',
  'mono-key',
  'mono-key-small',
];

const tags: TextTag[] = ['span', 'p', 'h1', 'h2', 'h3', 'h4', 'label', 'div', 'a'];

describe('resolveTextView', () => {
  it('defaults to body-regular and p', () => {
    const view = resolveTextView({});

    expect(view.className).toBe(`${textClassNames.root} ${textClassNames['body-regular']}`);
    expect(view.tag).toBe('p');
  });

  it.each(variants)('applies the %s variant modifier', (variant) => {
    const view = resolveTextView({ variant });

    expect(view.className).toBe(`${textClassNames.root} ${textClassNames[variant]}`);
  });

  it.each(tags)('uses the %s tag when as is set', (as) => {
    const view = resolveTextView({ as });

    expect(view.tag).toBe(as);
  });

  it('appends the consumer className last', () => {
    const view = resolveTextView({ variant: 'heading-h1', className: 'page-title' });

    expect(view.className).toBe(
      `${textClassNames.root} ${textClassNames['heading-h1']} page-title`,
    );
  });
});
