import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { selectClassNames } from '../../../core';
import { Select } from '../Select';

const BOARDS = [
  { value: 'dev', label: 'Разработка', meta: 'DEV' },
  { value: 'fin', label: 'Финансы', meta: 'FIN' },
];

// NF-31.5 (ADR-091, р. 12): замок закрытой доски справа от названия, перед ключом.
describe('Select — renderOptionBadge', () => {
  it('draws the badge after the label and before the meta, named for screen readers', async () => {
    render(
      <Select
        label="Доска"
        presentation="panel"
        options={BOARDS}
        renderOptionBadge={(option) =>
          option.value === 'fin' ? <span role="img" aria-label="Закрытая доска" /> : null
        }
      />,
    );
    await userEvent.setup().click(screen.getByRole('combobox', { name: 'Доска' }));
    const fin = screen.getByRole('option', { name: /Финансы/ });
    expect(fin).toHaveAccessibleName(expect.stringContaining('Закрытая доска'));
    const badge = fin.querySelector(`.${selectClassNames.optionBadge}`);
    expect(badge?.nextElementSibling).toHaveClass(selectClassNames.optionMeta);
    expect(
      screen
        .getByRole('option', { name: /Разработка/ })
        .querySelector(`.${selectClassNames.optionBadge}`),
    ).toBeNull();
  });
});

// NF-33.4 (ADR-093, р. 7): метка «Гость» — Badge neutral сразу за подписью.
describe('Select — option.badge', () => {
  const PEOPLE = [
    { value: 'none', label: 'Не назначен', tone: 'muted' as const },
    { value: 'am', label: 'А. Морозов', initials: 'АМ', badge: 'Гость', meta: 'текущий' },
    { value: 'kk', label: 'К. Кузнецова', initials: 'КК' },
  ];

  it('puts a neutral badge right after the label, inside the option name', async () => {
    render(
      <Select label="Исполнитель" presentation="panel" optionStyle="picker" options={PEOPLE} />,
    );
    await userEvent.setup().click(screen.getByRole('combobox', { name: 'Исполнитель' }));
    const guest = screen.getByRole('option', { name: /А. Морозов/ });
    expect(guest).toHaveAccessibleName(expect.stringContaining('Гость'));
    const line = guest.querySelector(`.${selectClassNames.optionLine}`) as HTMLElement;
    expect(line.firstElementChild).toHaveClass(selectClassNames.optionLabel);
    expect(line.lastElementChild).toHaveClass('ambt-badge', 'ambt-badge--neutral');
    expect(line.lastElementChild).toHaveTextContent('Гость');
    // Мета «текущий» — по-прежнему справа, вне строки подписи.
    expect(guest.querySelector(`.${selectClassNames.optionMeta}`)?.parentElement).toBe(guest);
    const plain = screen.getByRole('option', { name: 'К. Кузнецова' });
    expect(plain.querySelector(`.${selectClassNames.optionLine}`)).toBeNull();
    expect(plain.querySelector('.ambt-badge')).toBeNull();
  });

  it('keeps the badge in the 375 sheet', async () => {
    render(<Select label="Исполнитель" presentation="sheet" options={PEOPLE} />);
    await userEvent.setup().click(screen.getByRole('combobox', { name: 'Исполнитель' }));
    const guest = screen.getByRole('option', { name: /А. Морозов/ });
    expect(guest.querySelector('.ambt-badge--neutral')).toHaveTextContent('Гость');
  });
});
