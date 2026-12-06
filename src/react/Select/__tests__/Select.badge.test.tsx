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
