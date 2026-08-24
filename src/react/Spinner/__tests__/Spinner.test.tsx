import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { spinnerClassNames } from '../../../core';
import { Spinner } from '../Spinner';

describe('Spinner', () => {
  it('exposes a status role with the default label', () => {
    render(<Spinner />);

    expect(screen.getByRole('status')).toHaveTextContent('Загрузка');
  });

  it('defaults to 14px and the default tone', () => {
    render(<Spinner />);

    expect(screen.getByRole('status')).toHaveClass(
      spinnerClassNames.root,
      spinnerClassNames.size14,
      spinnerClassNames.default,
    );
  });

  it('applies size and tone', () => {
    render(<Spinner size={12} tone="on-color" />);

    expect(screen.getByRole('status')).toHaveClass(
      spinnerClassNames.size12,
      spinnerClassNames.onColor,
    );
  });

  it('merges the consumer className and label', () => {
    render(<Spinner className="form-spinner" label="Сохраняем" />);

    const node = screen.getByRole('status');
    expect(node).toHaveClass('form-spinner');
    expect(node).toHaveTextContent('Сохраняем');
  });
});
