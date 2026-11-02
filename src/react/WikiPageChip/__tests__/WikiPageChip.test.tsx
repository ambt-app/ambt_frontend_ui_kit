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
        unavailable="denied"
        unavailableLabel="Нет доступа"
      />,
    );

    const chip = screen.getByRole('link', { name: 'Нет доступа' });
    expect(chip).toHaveClass(wikiPageChipClassNames.denied);
    expect(chip).toHaveTextContent(/^Нет доступа$/);
  });

  it('draws a deleted page dashed with its label', () => {
    render(<WikiPageChip unavailable="deleted" unavailableLabel="Удалено" data-testid="chip" />);

    const chip = screen.getByTestId('chip');
    expect(chip.tagName).toBe('SPAN');
    expect(chip).toHaveClass(wikiPageChipClassNames.deleted);
    expect(chip).toHaveTextContent(/^Удалено$/);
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
