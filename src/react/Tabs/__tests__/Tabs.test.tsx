import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { tabsClassNames } from '../../../core/Tabs';
import type { TabsItem } from '../model/types';
import { Tabs } from '../Tabs';

const items: TabsItem[] = [
  { id: 'boards', label: 'Доски' },
  { id: 'tasks', label: 'Задачи' },
  { id: 'members', label: 'Участники' },
];

/** Управляемая обёртка: компонент состояния не держит, а стрелки его меняют. */
const Controlled = ({
  initial = 'boards',
  rowItems = items,
  onChange,
}: {
  initial?: string;
  rowItems?: TabsItem[];
  onChange?: (id: string) => void;
}) => {
  const [activeId, setActiveId] = useState(initial);
  return (
    <Tabs
      items={rowItems}
      activeId={activeId}
      label="Разделы трекера"
      panelId="tracker-panel"
      onChange={(id) => {
        setActiveId(id);
        onChange?.(id);
      }}
    />
  );
};

describe('Tabs (react)', () => {
  it('announces the row and its tabs', () => {
    render(<Controlled />);

    expect(screen.getByRole('tablist', { name: 'Разделы трекера' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(3);
    expect(screen.getByRole('tab', { name: 'Доски' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Задачи' })).toHaveAttribute('aria-selected', 'false');
  });

  // Без aria-controls role="tab" объявляет вкладки, но не говорит, чем они
  // управляют, — для скринридера это хуже обычных кнопок.
  it('points every tab at the panel', () => {
    render(<Controlled />);

    for (const tab of screen.getAllByRole('tab')) {
      expect(tab).toHaveAttribute('aria-controls', 'tracker-panel');
    }
  });

  // Из ряда фокусом достижима только активная вкладка: остальные листаются
  // стрелками, а Tab уводит к содержимому панели.
  it('keeps a single tab in the tab order', () => {
    render(<Controlled />);

    expect(screen.getByRole('tab', { name: 'Доски' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Задачи' })).toHaveAttribute('tabindex', '-1');
  });

  it('reports the clicked tab', async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);

    await userEvent.click(screen.getByRole('tab', { name: 'Участники' }));

    expect(onChange).toHaveBeenCalledWith('members');
  });

  it('moves the selection with arrows and wraps around', async () => {
    render(<Controlled />);
    const first = screen.getByRole('tab', { name: 'Доски' });
    first.focus();

    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Задачи' })).toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{ArrowLeft}');
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Участники' })).toHaveAttribute('aria-selected', 'true');
  });

  // Фокус едет за выбором: иначе следующая стрелка считалась бы от вкладки,
  // которая уже не активна и потому вышла из порядка обхода.
  it('carries the focus to the selected tab', async () => {
    render(<Controlled />);
    screen.getByRole('tab', { name: 'Доски' }).focus();

    await userEvent.keyboard('{ArrowRight}');

    expect(screen.getByRole('tab', { name: 'Задачи' })).toHaveFocus();
  });

  it('jumps to the edges with Home and End', async () => {
    render(<Controlled initial="tasks" />);
    screen.getByRole('tab', { name: 'Задачи' }).focus();

    await userEvent.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Участники' })).toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Доски' })).toHaveAttribute('aria-selected', 'true');
  });

  it('skips a disabled tab on arrows', async () => {
    const rowItems: TabsItem[] = [
      { id: 'boards', label: 'Доски' },
      { id: 'tasks', label: 'Задачи', disabled: true },
      { id: 'members', label: 'Участники' },
    ];
    render(<Controlled rowItems={rowItems} />);
    screen.getByRole('tab', { name: 'Доски' }).focus();

    await userEvent.keyboard('{ArrowRight}');

    expect(screen.getByRole('tab', { name: 'Участники' })).toHaveAttribute('aria-selected', 'true');
  });

  // Лента колонок канбана: точка категории и счётчик задач в пункте.
  it('renders the dot and the count of a column ribbon', () => {
    const { container } = render(
      <Tabs
        items={[{ id: 'backlog', label: 'Бэклог', count: 3, dot: 'neutral' }]}
        activeId="backlog"
        label="Колонки доски"
        scrollable
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('tab', { name: /Бэклог/ })).toHaveTextContent('3');
    expect(container.querySelector(`.${tabsClassNames.dotNeutral}`)).toBeInTheDocument();
    expect(container.querySelector(`.${tabsClassNames.scrollable}`)).toBeInTheDocument();
  });

  // Счётчик со значением 0 — это «задач нет», а не «счётчика нет»: пустая
  // колонка обязана показать ноль, иначе она выглядит как ещё не загруженная.
  it('keeps a zero count visible', () => {
    render(
      <Tabs
        items={[{ id: 'done', label: 'Готово', count: 0 }]}
        activeId="done"
        label="Колонки доски"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('tab', { name: /Готово/ })).toHaveTextContent('0');
  });

  it('lets the consumer own the item ids', () => {
    render(
      <Tabs
        items={items}
        activeId="boards"
        label="Разделы трекера"
        idPrefix="tracker-nav"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('tab', { name: 'Доски' })).toHaveAttribute('id', 'tracker-nav-boards');
  });
});
