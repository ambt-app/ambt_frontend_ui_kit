import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checklistProgressClassNames as cls } from '../../../core';
import { ChecklistProgress } from '../ChecklistProgress';

describe('ChecklistProgress (react, K-56)', () => {
  it('renders nothing without items', () => {
    const { container } = render(<ChecklistProgress done={0} total={0} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('is a badge «3/5» with an image role and a name', () => {
    render(<ChecklistProgress done={3} total={5} label="Чек-лист: отмечено 3 из 5" />);
    const badge = screen.getByRole('img', { name: 'Чек-лист: отмечено 3 из 5' });
    expect(badge).toHaveTextContent('3/5');
    expect(badge).not.toHaveClass(cls.complete);
  });

  it('is a progress bar «3 из 5» in the drawer', () => {
    render(
      <ChecklistProgress
        variant="bar"
        done={3}
        total={5}
        text="3 из 5"
        label="Чек-лист описания"
      />,
    );
    const bar = screen.getByRole('progressbar', { name: 'Чек-лист описания' });
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '5');
    expect(bar).toHaveAttribute('aria-valuenow', '3');
    expect(bar).toHaveTextContent('3 из 5');
    expect(bar.querySelector(`.${cls.fill}`)).toHaveStyle({ width: '60%' });
  });

  it('takes the «done» tone and an English default name when all are checked', () => {
    render(<ChecklistProgress done={5} total={5} />);
    expect(screen.getByRole('img', { name: 'Checklist: all 5 checked' })).toHaveClass(cls.complete);
  });
});
