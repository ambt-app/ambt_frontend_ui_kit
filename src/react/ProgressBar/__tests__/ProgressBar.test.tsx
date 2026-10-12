import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { progressBarClassNames } from '../../../core';
import { ProgressBar } from '../ProgressBar';

describe('ProgressBar (react)', () => {
  it('is a named progress bar with the value in whole percent', () => {
    render(<ProgressBar value={63.6} aria-label="Загрузка svc-tracker.pdf" />);

    const bar = screen.getByRole('progressbar', { name: 'Загрузка svc-tracker.pdf' });
    expect(bar).toHaveAttribute('aria-valuenow', '64');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar.querySelector<HTMLElement>(`.${progressBarClassNames.fill}`)?.style.width).toBe(
      '64%',
    );
  });
});
