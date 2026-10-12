import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { badgeClassNames, versionListClassNames } from '../../../core';
import type { VersionListItem } from '../model/types';
import { VersionList } from '../VersionList';

const ITEMS: VersionListItem[] = [
  {
    id: '13',
    title: 'Версия 13 · восстановлена версия 9',
    author: 'Т. Алиев',
    time: 'только что',
    current: true,
  },
  {
    id: '12',
    title: 'Версия 12',
    author: 'К. Кузнецова',
    time: 'сегодня, 14:07',
    authorBadge: 'AI',
    authorBadgeLabel: 'через AI-агента',
  },
  { id: '11', title: 'Версия 11', author: 'Т. Алиев', time: 'вчера, 18:12' },
  { id: '9', title: 'Версия 9', author: 'Д. Соколова', time: '26 авг' },
];

const row = (name: RegExp): HTMLElement => screen.getByRole('button', { name });

describe('VersionList (react)', () => {
  it('lists the versions with the current mark and the agent mark', () => {
    render(<VersionList items={ITEMS} label="История версий" currentLabel="текущая" />);

    const list = screen.getByRole('list', { name: 'История версий' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(4);
    const top = row(/^Версия 13/);
    expect(top).toHaveAccessibleName(
      'Версия 13 · восстановлена версия 9, Т. Алиев, только что, текущая',
    );
    expect(top.querySelector(`.${badgeClassNames.neutral}`)).toHaveTextContent('текущая');
    // «AI» на экране — метка, словами — в доступном имени.
    const agent = row(/^Версия 12/);
    expect(agent).toHaveAccessibleName('Версия 12, К. Кузнецова через AI-агента, сегодня, 14:07');
    expect(agent).toHaveTextContent('К. КузнецоваAI · сегодня, 14:07');
  });

  it('marks the open version and opens one on a press', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<VersionList items={ITEMS} label="История версий" selectedId="9" onSelect={onSelect} />);

    expect(row(/^Версия 9/)).toHaveAttribute('aria-current', 'true');
    expect(row(/^Версия 9/)).toHaveClass(versionListClassNames.rowSelected);
    expect(row(/^Версия 12/)).not.toHaveAttribute('aria-current');

    await user.click(row(/^Версия 11/));
    expect(onSelect).toHaveBeenCalledWith('11');
  });

  // Одна остановка Tab — на открытой версии; стрелки двигают фокус, Enter открывает.
  it('keeps one Tab stop and walks the rows with the arrows', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <>
        <button type="button">До</button>
        <VersionList items={ITEMS} label="История версий" selectedId="12" onSelect={onSelect} />
      </>,
    );

    await user.click(screen.getByRole('button', { name: 'До' }));
    await user.tab();
    expect(row(/^Версия 12/)).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(row(/^Версия 11/)).toHaveFocus();
    // Стрелка двигает только фокус: открытие версии дорогое.
    expect(onSelect).not.toHaveBeenCalled();

    await user.keyboard('{End}');
    expect(row(/^Версия 9/)).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(row(/^Версия 9/)).toHaveFocus();
    await user.keyboard('{Home}');
    expect(row(/^Версия 13/)).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith('13');
    // Остановка Tab ушла за фокусом и осталась одна.
    const stops = within(screen.getByRole('list'))
      .getAllByRole('button')
      .filter((node) => node.getAttribute('tabindex') === '0');
    expect(stops).toEqual([row(/^Версия 13/)]);
  });

  it('shows the skeleton and a hidden loading line while loading', () => {
    const { container } = render(
      <VersionList
        items={[]}
        label="История версий"
        status="loading"
        loadingLabel="Загрузка истории"
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Загрузка истории');
    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelectorAll(`.${versionListClassNames.skeleton}`)).toHaveLength(6);
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('reports the failure and retries on request', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <VersionList
        items={[]}
        label="История версий"
        status="error"
        errorTitle="Не удалось загрузить историю"
        errorText="Проверьте соединение и повторите запрос."
        retryLabel="Повторить"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Не удалось загрузить историю');
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
