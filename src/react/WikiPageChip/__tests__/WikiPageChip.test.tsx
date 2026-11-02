import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { wikiPageChipClassNames } from '../../../core';
import { WikiPageChip } from '../WikiPageChip';

describe('WikiPageChip (react)', () => {
  it('links to the page and reads the title and the space', () => {
    render(<WikiPageChip href="?wiki=128" title="Регламент релиза" space="Разработка" />);

    const chip = screen.getByRole('link', { name: 'Регламент релиза · Разработка' });
    expect(chip).toHaveAttribute('href', '?wiki=128');
    expect(chip.querySelector(`.${wikiPageChipClassNames.icon} svg`)).not.toBeNull();
    expect(chip.querySelector(`.${wikiPageChipClassNames.space}`)).toHaveTextContent('Разработка');
  });

  it('hides the title and the space without access', () => {
    render(
      <WikiPageChip
        href="?wiki=129"
        title="Секрет"
        space="Закрытое"
        unavailable="noAccess"
        noAccessLabel="Нет доступа"
      />,
    );

    const chip = screen.getByRole('link', { name: 'Нет доступа' });
    expect(chip).toHaveClass(wikiPageChipClassNames.noAccess);
    expect(chip).toHaveTextContent(/^Нет доступа$/);
  });

  it('draws a deleted page dashed with the English default label', () => {
    render(<WikiPageChip unavailable="deleted" data-testid="chip" />);

    const chip = screen.getByTestId('chip');
    expect(chip.tagName).toBe('SPAN');
    expect(chip).toHaveClass(wikiPageChipClassNames.deleted);
    expect(chip).toHaveTextContent(/^Deleted$/);
  });

  it('keeps the title of a trashed page and marks it', () => {
    render(
      <WikiPageChip
        href="?wiki=135"
        title="Черновик"
        space="Разработка"
        trashed
        trashedLabel="в корзине"
      />,
    );

    const chip = screen.getByRole('link', { name: 'Черновик · Разработка · в корзине' });
    expect(chip).toHaveClass(wikiPageChipClassNames.trashed);
  });

  it('shows a busy placeholder while the brief loads', () => {
    render(<WikiPageChip href="?wiki=128" title="Старое" loading />);

    const chip = screen.getByRole('link', { name: 'Loading' });
    expect(chip).toHaveAttribute('aria-busy', 'true');
    expect(chip.querySelector(`.${wikiPageChipClassNames.placeholder}`)).not.toBeNull();
    expect(chip).not.toHaveTextContent('Старое');
  });

  it('keeps the handlers of the consumer on the link', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(<WikiPageChip href="?wiki=128" title="Регламент" onClick={onClick} />);

    await user.click(screen.getByRole('link', { name: 'Регламент' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('takes the name of the consumer over the built one', () => {
    render(<WikiPageChip href="#" title="Регламент" aria-label="Страница «Регламент»" />);

    expect(screen.getByRole('link', { name: 'Страница «Регламент»' })).toBeInTheDocument();
  });
});
