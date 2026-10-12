import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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

  it('stays plain text without a link', () => {
    const { container } = render(<TaskChip taskKey="DEV-14" title="Задача" />);

    expect(screen.queryByRole('link')).toBeNull();
    expect(container.firstElementChild?.tagName).toBe('SPAN');
    expect(container).toHaveTextContent('DEV-14Задача');
  });
});
