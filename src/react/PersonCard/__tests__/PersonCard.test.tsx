import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { personCardClassNames } from '../../../core';
import { PersonCard, PersonCardSection } from '../PersonCard';

describe('PersonCard (react)', () => {
  it('shows the person with the facts that have a value', () => {
    render(
      <PersonCard
        name="Дарья Соколова"
        initials="ДС"
        position="Ведущий инженер"
        email="d.sokolova@example.com"
        department="Разработка"
        memberRole="Администратор"
        emailLabel="Почта"
        departmentLabel="Отдел"
        roleLabel="Роль"
      />,
    );

    const card = screen.getByRole('article', { name: 'Дарья Соколова' });
    expect(within(card).getByText('Ведущий инженер')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'd.sokolova@example.com' })).toHaveAttribute(
      'href',
      'mailto:d.sokolova@example.com',
    );
    expect(within(card).getByText('Отдел').nextElementSibling).toHaveTextContent('Разработка');
    // Дата вступления не пришла — строки нет.
    expect(within(card).queryByText('Member since')).toBeNull();
  });

  it('renders the product blocks and closes the drawer', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <PersonCard name="Дарья Соколова" onClose={onClose} closeLabel="Закрыть">
        <PersonCardSection title="Задачи">
          <ul>
            <li>DEV-14</li>
          </ul>
        </PersonCardSection>
      </PersonCard>,
    );

    expect(screen.getByRole('region', { name: 'Задачи' })).toHaveTextContent('DEV-14');
    await user.click(screen.getByRole('button', { name: /Закрыть/ }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows placeholders and no data while loading', () => {
    const { container } = render(
      <PersonCard status="loading" name="Дарья" email="d@example.com" loadingLabel="Загрузка">
        <PersonCardSection title="Задачи">DEV-14</PersonCardSection>
      </PersonCard>,
    );

    const card = screen.getByRole('article', { name: 'Загрузка' });
    expect(card).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelectorAll(`.${personCardClassNames.placeholder}`)).toHaveLength(2);
    expect(card).not.toHaveTextContent('Дарья');
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('shows a former member without any data', () => {
    render(
      <PersonCard status="former" name="Дарья Соколова" email="d@example.com">
        <PersonCardSection title="Задачи">DEV-14</PersonCardSection>
      </PersonCard>,
    );

    const status = screen.getByRole('status', { name: 'Former member' });
    expect(status).not.toHaveTextContent('Дарья');
    expect(status).not.toHaveTextContent('d@example.com');
    expect(screen.queryByText('DEV-14')).toBeNull();
  });

  // Ревью #123: атрибуты потребителя не пропадают при переходе в состояние.
  it('keeps the attributes of the consumer in the former and error states', () => {
    const { rerender } = render(<PersonCard status="former" id="card" data-testid="card" />);

    expect(screen.getByTestId('card')).toHaveAttribute('id', 'card');
    expect(screen.getByTestId('card')).toHaveAttribute('role', 'status');

    rerender(<PersonCard status="error" id="card" data-testid="card" />);
    expect(screen.getByRole('status', { name: "Couldn't load" })).toHaveAttribute('id', 'card');
  });

  it('offers retry after an error', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<PersonCard status="error" onRetry={onRetry} retryLabel="Повторить" />);

    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
