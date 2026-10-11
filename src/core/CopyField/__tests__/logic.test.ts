import { describe, expect, it } from 'vitest';
import { copyFieldClassNames } from '../classNames';
import { resolveCopyFieldView } from '../logic';

describe('resolveCopyFieldView', () => {
  it('draws the rest state', () => {
    const view = resolveCopyFieldView({ state: 'idle', className: 'extra' });

    expect(view.rootClassName).toBe(`${copyFieldClassNames.root} extra`);
    expect(view.buttonClassName).toBe(copyFieldClassNames.button);
    expect(view.showNotice).toBe(false);
  });

  it('paints the button --ok while copied', () => {
    expect(resolveCopyFieldView({ state: 'copied' }).buttonClassName).toBe(
      `${copyFieldClassNames.button} ${copyFieldClassNames.buttonCopied}`,
    );
  });

  // NF-13.17: строка над полем — только после отказа и только с текстом потребителя.
  it('shows the notice only after a failure with a consumer text', () => {
    expect(resolveCopyFieldView({ state: 'failed', hasClipboardErrorText: true })).toMatchObject({
      rootClassName: `${copyFieldClassNames.root} ${copyFieldClassNames.failed}`,
      showNotice: true,
    });
    expect(resolveCopyFieldView({ state: 'failed' }).showNotice).toBe(false);
    expect(resolveCopyFieldView({ state: 'idle', hasClipboardErrorText: true }).showNotice).toBe(
      false,
    );
  });
});
