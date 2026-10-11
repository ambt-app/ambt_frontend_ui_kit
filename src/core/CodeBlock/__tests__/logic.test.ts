import { describe, expect, it } from 'vitest';
import { codeBlockClassNames } from '../classNames';
import { resolveCodeBlockView } from '../logic';

describe('resolveCodeBlockView', () => {
  it('draws the header, the code and the copy button', () => {
    const view = resolveCodeBlockView({ state: 'idle', className: 'extra' });

    expect(view.rootClassName).toBe(`${codeBlockClassNames.root} extra`);
    expect(view.codeClassName).toBe(codeBlockClassNames.code);
    expect(view.buttonClassName).toBe(codeBlockClassNames.button);
  });

  it('paints the button --ok while copied', () => {
    expect(resolveCodeBlockView({ state: 'copied' }).buttonClassName).toBe(
      `${codeBlockClassNames.button} ${codeBlockClassNames.buttonCopied}`,
    );
  });
});
