import { describe, expect, it } from 'vitest';
import { textareaClassNames } from '../classNames';
import { fitTextareaHeight, limitTextareaRows, resolveTextareaView } from '../logic';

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

  it('shows the hint only when the adapter reports one', () => {
    expect(resolveTextareaView({}).showHint).toBe(false);
    expect(resolveTextareaView({ hasHint: true }).showHint).toBe(true);
    expect(resolveTextareaView({}).hintClassName).toBe(textareaClassNames.hint);
  });

  it('appends the consumer className last', () => {
    expect(
      resolveTextareaView({ className: 'task-description' }).rootClassName.endsWith(
        'task-description',
      ),
    ).toBe(true);
  });
});

describe('Textarea autoGrow', () => {
  it('marks a growing control', () => {
    expect(resolveTextareaView({ autoGrow: true }).controlClassName).toBe(
      `${textareaClassNames.control} ${textareaClassNames.controlAutoGrow}`,
    );
    expect(resolveTextareaView({}).controlClassName).toBe(textareaClassNames.control);
  });

  // Сначала `auto`: иначе стёртый текст поле не сжал бы.
  it('fits the height to the text and leaves it to the styles without layout', () => {
    const control = document.createElement('textarea');
    control.style.height = '300px';
    Object.defineProperty(control, 'scrollHeight', { configurable: true, value: 64 });

    fitTextareaHeight(control);
    expect(control.style.height).toBe('64px');

    Object.defineProperty(control, 'scrollHeight', { configurable: true, value: 0 });
    fitTextareaHeight(control);
    expect(control.style.height).toBe('');
    expect(() => fitTextareaHeight(null)).not.toThrow();
  });
});

describe('limitTextareaRows', () => {
  // Предел в строках: строка × число + поля сверху и снизу.
  it('caps a growing field at the given rows', () => {
    const control = document.createElement('textarea');
    control.style.lineHeight = '20px';
    control.style.paddingTop = '10px';
    control.style.paddingBottom = '10px';
    document.body.append(control);

    limitTextareaRows(control, 5);
    expect(control.style.maxHeight).toBe('120px');

    limitTextareaRows(control, undefined);
    expect(control.style.maxHeight).toBe('');
    control.remove();
  });
});
