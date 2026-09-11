import { describe, expect, it } from 'vitest';
import { hasContent } from '../content';

describe('hasContent', () => {
  // Значения, которые не дают узла: идиома `cond && <X />` при ложном условии
  // передаёт `false` или `''`, и слот при этом не передан.
  it.each([null, undefined, false, true, ''])('treats %j as no content', (node) => {
    expect(hasContent(node)).toBe(false);
  });

  it.each([0, 'text', {}])('treats %j as content', (node) => {
    expect(hasContent(node)).toBe(true);
  });

  it('treats an array as empty only when every member is empty', () => {
    expect(hasContent([])).toBe(false);
    expect(hasContent([false, null, ['']])).toBe(false);
    expect(hasContent([false, 'text'])).toBe(true);
  });
});
