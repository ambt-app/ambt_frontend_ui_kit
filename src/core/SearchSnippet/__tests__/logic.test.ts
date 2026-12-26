import { describe, expect, it } from 'vitest';
import { searchSnippetClassNames as c } from '../classNames';
import { resolveSearchSnippetView } from '../logic';

describe('resolveSearchSnippetView', () => {
  it('md — корень без модификатора', () => {
    const view = resolveSearchSnippetView({});

    expect(view.rootClassName).toBe(c.root);
    expect(view.hitClassName).toBe(c.hit);
  });

  it('sm и класс потребителя', () => {
    expect(resolveSearchSnippetView({ size: 'sm', className: 'row__text' }).rootClassName).toBe(
      `${c.root} ${c.sm} row__text`,
    );
  });
});
