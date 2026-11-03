import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { wikiPageChipClassNames } from '../../../core';
import { WikiPageChip } from '../WikiPageChip';

describe('WikiPageChip (react)', () => {
  it('links to the page with its title and space', () => {
    render(
      <WikiPageChip href="?wiki=91" number="91" title="Комментарии к задачам" space="Разработка" />,
    );

    const chip = screen.getByRole('link', { name: /Комментарии к задачам/ });
    expect(chip).toHaveAttribute('href', '?wiki=91');
    expect(chip).toHaveTextContent('Комментарии к задачам· Разработка');
    expect(chip.querySelector(`.${wikiPageChipClassNames.icon} svg`)).not.toBeNull();
  });

  it('keeps the link of a trashed page and marks it instead of the space', () => {
    render(
      <WikiPageChip
        href="?wiki=91"
        title="Черновик"
        space="Разработка"
        trashed
        trashedLabel="в корзине"
      />,
    );

    const chip = screen.getByRole('link', { name: /Черновик/ });
    expect(chip).toHaveClass(wikiPageChipClassNames.off);
    expect(chip).toHaveTextContent('Черновик· в корзине');
  });

  it('marks a page of an archived space after the space', () => {
    render(
      <WikiPageChip href="?wiki=91" title="План" space="Пилот" archived archivedLabel="в архиве" />,
    );

    expect(screen.getByRole('link', { name: /План/ })).toHaveTextContent('План· Пилот · в архиве');
  });

  it.each([
    ['noAccess', 'нет доступа'],
    ['deleted', 'удалена'],
  ] as const)('shows a %s page by its number and drops the link', (unavailable, label) => {
    render(
      <WikiPageChip
        href="?wiki=91"
        number="91"
        title="Секрет"
        space="Закрытое"
        unavailable={unavailable}
        pageLabel="Страница"
        noAccessLabel="нет доступа"
        deletedLabel="удалена"
        aria-label="Открыть страницу"
        data-testid="chip"
      />,
    );

    expect(screen.queryByRole('link')).toBeNull();
    const chip = screen.getByTestId('chip');
    expect(chip.tagName).toBe('SPAN');
    expect(chip).not.toHaveAttribute('aria-label');
    expect(chip).toHaveClass(wikiPageChipClassNames.off);
    expect(chip).toHaveTextContent(`Страница 91· ${label}`);
    expect(chip).not.toHaveTextContent('Секрет');
  });

  it('keeps the handlers of the consumer on the link', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(<WikiPageChip href="?wiki=91" title="Регламент" onClick={onClick} />);

    await user.click(screen.getByRole('link', { name: /Регламент/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  // Проверка #121: у недоступной страницы щелчок не открывает шторку.
  it('drops the handlers of the consumer from an unavailable page', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <WikiPageChip
        href="?wiki=91"
        number="91"
        unavailable="deleted"
        onClick={onClick}
        data-testid="chip"
      />,
    );

    await user.click(screen.getByTestId('chip'));
    expect(onClick).not.toHaveBeenCalled();
  });
});
