import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { taskChipClassNames } from '../../../core';
import { TaskChip } from '../TaskChip';

describe('TaskChip (react)', () => {
  it('links to the task and reads the key, the title and the status', () => {
    render(
      <TaskChip
        href="/tracker/t/DEV-14"
        target="_blank"
        rel="noopener"
        taskKey="DEV-14"
        title="Перенести авторизацию на новый шлюз"
        status="В работе"
        statusTone="progress"
        type="task"
      />,
    );

    const chip = screen.getByRole('link', {
      name: 'DEV-14 · Перенести авторизацию на новый шлюз · В работе',
    });
    expect(chip).toHaveAttribute('href', '/tracker/t/DEV-14');
    expect(chip).toHaveAttribute('target', '_blank');
    expect(chip.querySelector(`.${taskChipClassNames.type} svg`)).not.toBeNull();
    expect(chip.querySelector(`.${taskChipClassNames.dotProgress}`)).not.toBeNull();
  });

  it('shows only the key without access to the tracker', () => {
    render(<TaskChip href="/tracker/t/OPS-7" taskKey="OPS-7" />);

    const chip = screen.getByRole('link', { name: 'OPS-7' });
    expect(chip).toHaveTextContent(/^OPS-7$/);
    expect(chip.querySelector(`.${taskChipClassNames.type}`)).toBeNull();
  });

  it('draws an archived task dashed without the type and the dot', () => {
    render(
      <TaskChip
        href="/tracker/t/PIL-3"
        taskKey="PIL-3"
        title="Опрос пилотных команд"
        status="в архиве"
        type="task"
        archived
      />,
    );

    const chip = screen.getByRole('link', { name: 'PIL-3 · Опрос пилотных команд · в архиве' });
    expect(chip).toHaveClass(taskChipClassNames.archived);
    expect(chip.querySelector(`.${taskChipClassNames.type}`)).toBeNull();
    expect(chip.querySelector(`.${taskChipClassNames.dot}`)).toBeNull();
  });

  it('shows the key, a lock and the label without access to the task', () => {
    render(
      <TaskChip
        href="?task=SEC-2"
        taskKey="SEC-2"
        title="Секрет"
        status="В работе"
        type="bug"
        unavailable="noAccess"
        noAccessLabel="Нет доступа"
      />,
    );

    const chip = screen.getByRole('link', { name: 'SEC-2 · Нет доступа' });
    expect(chip).toHaveClass(taskChipClassNames.noAccess);
    expect(chip).toHaveTextContent(/^SEC-2Нет доступа$/);
    expect(chip.querySelector(`.${taskChipClassNames.type} svg`)).not.toBeNull();
    expect(chip.querySelector(`.${taskChipClassNames.typeBug}`)).toBeNull();
    expect(chip.querySelector(`.${taskChipClassNames.dot}`)).toBeNull();
  });

  it('draws a deleted task dashed with its label', () => {
    render(<TaskChip taskKey="DEV-9" unavailable="deleted" />);

    expect(screen.getByText('Deleted').parentElement).toHaveClass(taskChipClassNames.deleted);
  });

  // Без ссылки атрибуты и обработчики потребителя не теряются (ревью #103).
  it('stays plain text without a link and keeps the attributes of the consumer', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { container } = render(
      <TaskChip taskKey="OPS-7" id="chip" data-testid="chip" onClick={onClick} />,
    );

    expect(screen.queryByRole('link')).toBeNull();
    const chip = screen.getByTestId('chip');
    expect(chip).toBe(container.firstElementChild);
    expect(chip.tagName).toBe('SPAN');
    expect(chip).toHaveAttribute('id', 'chip');
    expect(chip).not.toHaveAttribute('aria-label');
    expect(chip).toHaveTextContent(/^OPS-7$/);
    await user.click(chip);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('takes the name of the consumer over the built one', () => {
    render(<TaskChip href="#" taskKey="DEV-14" title="Задача" aria-label="Задача DEV-14" />);

    expect(screen.getByRole('link', { name: 'Задача DEV-14' })).toBeInTheDocument();
  });
});
