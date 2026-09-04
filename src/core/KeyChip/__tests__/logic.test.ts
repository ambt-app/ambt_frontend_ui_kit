import { describe, expect, it } from 'vitest';
import { keyChipClassNames } from '../classNames';
import { resolveKeyChipView } from '../logic';

describe('resolveKeyChipView', () => {
  it('defaults to bordered 12px', () => {
    expect(resolveKeyChipView({}).className).toBe(
      `${keyChipClassNames.root} ${keyChipClassNames.bordered} ${keyChipClassNames.size115}`,
    );
  });

  it('applies the plain variant', () => {
    expect(resolveKeyChipView({ variant: 'plain' }).className).toContain(keyChipClassNames.plain);
  });

  it('applies the 11px size', () => {
    expect(resolveKeyChipView({ size: 11 }).className).toContain(keyChipClassNames.size11);
  });

  it('appends the consumer className last', () => {
    expect(resolveKeyChipView({ className: 'card-key' }).className.endsWith('card-key')).toBe(true);
  });
});
