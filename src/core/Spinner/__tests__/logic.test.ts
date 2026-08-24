import { describe, expect, it } from 'vitest';
import { spinnerClassNames } from '../classNames';
import { resolveSpinnerView } from '../logic';

describe('resolveSpinnerView', () => {
  it('defaults to 14px and the default tone', () => {
    const view = resolveSpinnerView({});

    expect(view.className).toBe(
      `${spinnerClassNames.root} ${spinnerClassNames.size14} ${spinnerClassNames.default}`,
    );
    expect(view.role).toBe('status');
    expect(view.label).toBe('Загрузка');
  });

  it('applies the 12px size', () => {
    expect(resolveSpinnerView({ size: 12 }).className).toContain(spinnerClassNames.size12);
  });

  it('applies the on-color tone', () => {
    expect(resolveSpinnerView({ tone: 'on-color' }).className).toContain(spinnerClassNames.onColor);
  });

  it('keeps the consumer label and className', () => {
    const view = resolveSpinnerView({ label: 'Сохраняем', className: 'form-spinner' });

    expect(view.label).toBe('Сохраняем');
    expect(view.className.endsWith('form-spinner')).toBe(true);
  });
});
