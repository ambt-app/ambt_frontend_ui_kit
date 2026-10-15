import { describe, expect, it } from 'vitest';
import { textClassNames } from '../classNames';
import { resolveTextView } from '../logic';
import type { TextTag, TextVariant } from '../model/types';

const variants: TextVariant[] = [
  'display-h1',
  'display-h2',
  'body-regular',
  'body-small',
  'body-medium',
  'body-accent',
  'body-title-medium',
  'body-title-accent',
  'body-item-medium',
  'body-caption',
  'mono-label',
  'mono-small',
  'mono-caps',
];

describe('resolveTextView', () => {
  it('дефолт — body-regular в параграфе', () => {
    expect(resolveTextView({})).toStrictEqual({
      className: `${textClassNames.root} ${textClassNames['body-regular']}`,
      tag: 'p',
    });
  });

  it.each(variants)('вариант %s даёт свой модификатор', (variant) => {
    const view = resolveTextView({ variant });

    expect(view.className).toContain(textClassNames.root);
    expect(view.className).toContain(textClassNames[variant]);
  });

  it('прокидывает тег и внешний класс', () => {
    const view = resolveTextView({ variant: 'display-h2', as: 'h2' as TextTag, className: 'x' });

    expect(view.tag).toBe('h2');
    expect(view.className.endsWith(' x')).toBe(true);
  });
});
