import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { avatarClassNames, personCardClassNames as cls } from '../../../core';
import { PersonCard, PersonCardMore, PersonCardSection, PersonCardTask } from '../PersonCard';

describe('PersonCard (react)', () => {
  it('shows the person with the facts that have a value', () => {
    render(
      <PersonCard
        name="Дарья Соколова"
        initials="ДС"
        position="Фронтенд-разработчик"
        email="d.sokolova@taiga.team"
        memberRole="Участник"
        department="Разработка"
        emailLabel="Почта"
        roleLabel="Роль"
        departmentLabel="Отдел"
      />,
    );

    const card = screen.getByRole('article', { name: 'Дарья Соколова' });
    expect(within(card).getByText('Фронтенд-разработчик')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'd.sokolova@taiga.team' })).toHaveAttribute(
      'href',
      'mailto:d.sokolova@taiga.team',
    );
    expect(within(card).getByText('Отдел').nextElementSibling).toHaveTextContent('Разработка');
    expect(within(card).queryByText('Member since')).toBeNull();
    expect(card.querySelector(`.${avatarClassNames.size76}`)).toHaveTextContent('ДС');
  });

  it('renders the tasks block with rows, more and closes the drawer', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <PersonCard name="Тимур Алиев" onClose={onClose} closeLabel="Закрыть">
        <PersonCardSection title="Задачи">
          <PersonCardTask
            href="?task=DEV-14"
            taskKey="DEV-14"
            title="Перенести авторизацию на новый шлюз"
            type="bug"
            status="В работе"
            statusTone="progress"
          />
          <PersonCardMore href="/tracker/tasks?assignee=ta">Ещё 3 в трекере</PersonCardMore>
        </PersonCardSection>
      </PersonCard>,
    );

    const block = screen.getByRole('region', { name: 'Задачи' });
    const row = within(block).getByRole('link', {
      name: 'DEV-14 · Перенести авторизацию на новый шлюз · В работе',
    });
    expect(row.querySelector(`.${cls.rowTypeBug} svg`)).not.toBeNull();
    expect(row.querySelector(`.${cls.rowDotProgress}`)).not.toBeNull();
    expect(within(block).getByRole('link', { name: 'Ещё 3 в трекере' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Закрыть/ }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('says the block is empty', () => {
    render(
      <PersonCard name="Дарья Соколова">
        <PersonCardSection title="Задачи" emptyText="Открытых задач нет" />
      </PersonCard>,
    );

    expect(screen.getByRole('region', { name: 'Задачи' })).toHaveTextContent('Открытых задач нет');
  });

  it('shows a former member with the placeholder and no data', () => {
    const { container } = render(
      <PersonCard
        status="former"
        name="Дарья Соколова"
        email="d@taiga.team"
        formerLabel="Бывший участник"
      >
        <PersonCardSection title="Задачи">DEV-14</PersonCardSection>
      </PersonCard>,
    );

    const card = screen.getByRole('article', { name: 'Бывший участник' });
    expect(card).not.toHaveTextContent('Дарья');
    expect(card).not.toHaveTextContent('d@taiga.team');
    expect(container.querySelector(`.${avatarClassNames.former} svg`)).not.toBeNull();
    expect(screen.queryByText('DEV-14')).toBeNull();
  });

  it('shows a busy skeleton while loading', () => {
    render(<PersonCard status="loading" name="Дарья" loadingLabel="Загрузка" />);

    expect(screen.getByRole('status', { name: 'Загрузка' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Дарья')).toBeNull();
  });

  it('shows no access and offers retry after an error', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { container, rerender } = render(
      <PersonCard status="noAccess" stateTitle="Нет доступа" id="card" />,
    );

    // Атрибуты потребителя — на корне состояния, статус — на его панели.
    expect(screen.getByRole('status', { name: 'Нет доступа' })).toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('id', 'card');

    rerender(<PersonCard status="error" onRetry={onRetry} retryLabel="Повторить" id="card" />);
    expect(screen.getByRole('alert', { name: "Couldn't load" })).toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('id', 'card');
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  // NF-16.9: блок грузится — подпись и три полосы, aria-busy.
  it('shows a loading block under its title', () => {
    const { container } = render(
      <PersonCard name="Дарья Соколова">
        <PersonCardSection title="Задачи" loading />
      </PersonCard>,
    );

    const block = screen.getByRole('region', { name: 'Задачи' });
    expect(block).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelectorAll(`.${cls.sectionBar}`)).toHaveLength(3);
  });

  it('wires the photo into the 76 plate and the person skeleton while loading', () => {
    const { container, rerender } = render(
      <PersonCard name="Дарья Соколова" initials="ДС" avatarSrc="/a/ds.png" />,
    );

    expect(container.querySelector(`.${avatarClassNames.size76} img`)).toHaveAttribute(
      'src',
      '/a/ds.png',
    );

    rerender(<PersonCard status="loading" />);
    expect(container.querySelector('.ambt-entity-state__bar--avatar')).not.toBeNull();
  });
});

/** Строка задачи: ось «архив» и высота 40 на ≤ 767 (K-50, WK-07.23, WK-07.24). */
describe('PersonCardTask — archived and dense', () => {
  it('dims an archived task: no dot, no type colour, the word as status', () => {
    const { container } = render(
      <PersonCardTask
        href="/t/DEV-3"
        taskKey="DEV-3"
        title="Старый шлюз"
        type="bug"
        status="в архиве"
        statusTone="progress"
        archived
      />,
    );
    const row = screen.getByRole('link', { name: 'DEV-3 · Старый шлюз · в архиве' });
    expect(row).toHaveClass('ambt-person-card__row--archived');
    expect(container.querySelector('.ambt-person-card__row-dot')).toBeNull();
    expect(container.querySelector('.ambt-person-card__row-type--bug')).toBeNull();
    expect(container.querySelector('.ambt-person-card__row-type svg')).not.toBeNull();
  });

  it('keeps the icon place without a type and marks a dense row', () => {
    const { container } = render(<PersonCardTask taskKey="DEV-4" title="Без сводки" dense />);
    expect(container.querySelector('.ambt-person-card__row-type')).toBeEmptyDOMElement();
    expect(container.firstElementChild).toHaveClass('ambt-person-card__row--dense');
  });
});
