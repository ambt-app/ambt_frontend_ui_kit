import { describe, expect, it } from 'vitest';
import { textareaClassNames } from '../classNames';
import { resolveTextareaView } from '../logic';

describe('resolveTextareaView', () => {
  it('is neither error nor disabled by default', () => {
    const view = resolveTextareaView({});

    expect(view.rootClassName).toBe(textareaClassNames.root);
    expect(view.isDisabled).toBe(false);
  });

  it('adds the error modifier', () => {
    expect(resolveTextareaView({ hasError: true }).rootClassName).toContain(
      textareaClassNames.error,
    );
  });

  it('adds the disabled modifier', () => {
    const view = resolveTextareaView({ disabled: true });

    expect(view.rootClassName).toContain(textareaClassNames.disabled);
    expect(view.isDisabled).toBe(true);
  });

  it('appends the consumer className last', () => {
    expect(
      resolveTextareaView({ className: 'task-description' }).rootClassName.endsWith(
        'task-description',
      ),
    ).toBe(true);
  });
});
