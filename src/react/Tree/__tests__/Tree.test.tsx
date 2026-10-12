import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { treeClassNames } from '../../../core';
import type { TreeItem, TreeProps } from '../model/types';
import { Tree } from '../Tree';

const PAGES: TreeItem[] = [
  {
    id: 'arch',
    label: 'Архитектура',
    children: [
      {
        id: 'svc',
        label: 'Сервисы',
        children: [{ id: 'trk', label: 'svc-tracker' }],
      },
    ],
  },
  { id: 'proc', label: 'Процессы' },
];

const LABELS = {
  expand: (t: string) => `Развернуть «${t}»`,
  collapse: (t: string) => `Свернуть «${t}»`,
  add: (t: string) => `Новая страница внутри «${t}»`,
  loading: 'Загрузка страниц',
  errorTitle: 'Не удалось загрузить страницы',
  errorText: 'Проверьте соединение и повторите запрос.',
  retry: 'Повторить',
};

/** Панель пространства: раскрытие хранит потребитель, как продукт. */
const Panel = (props: Partial<TreeProps>) => {
  const [expanded, setExpanded] = useState<string[]>(['arch']);
  return (
    <>
      <button type="button">До</button>
      <Tree
        label="Страницы пространства «Разработка»"
        items={PAGES}
        expandedIds={expanded}
        onToggle={(id, open) =>
          setExpanded((list) => (open ? [...list, id] : list.filter((x) => x !== id)))
        }
        labels={LABELS}
        {...props}
      />
    </>
  );
};

const item = (name: string): HTMLElement => screen.getByRole('treeitem', { name });

describe('Tree (react)', () => {
  it('draws a flat tree with levels, places and expansion', () => {
    render(<Panel selectedId="svc" />);

    const tree = screen.getByRole('tree', { name: 'Страницы пространства «Разработка»' });
    expect(within(tree).getAllByRole('treeitem')).toHaveLength(3);
    expect(item('Архитектура')).toHaveAttribute('aria-level', '1');
    expect(item('Архитектура')).toHaveAttribute('aria-expanded', 'true');
    expect(item('Сервисы')).toHaveAttribute('aria-level', '2');
    expect(item('Сервисы')).toHaveAttribute('aria-expanded', 'false');
    expect(item('Сервисы')).toHaveAttribute('aria-selected', 'true');
    expect(item('Сервисы')).toHaveClass(treeClassNames.rowSelected);
    expect(item('Процессы')).not.toHaveAttribute('aria-expanded');
    expect(item('Процессы')).toHaveAttribute('aria-posinset', '2');
    expect(item('Процессы')).toHaveAttribute('aria-setsize', '2');
  });

  // APG: одна остановка Tab — открытая страница; стрелки ходят и раскрывают.
  it('keeps one Tab stop and walks, expands and collapses with the arrows', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<Panel selectedId="svc" onOpen={onOpen} />);

    await user.click(screen.getByRole('button', { name: 'До' }));
    await user.tab();
    expect(item('Сервисы')).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(item('Сервисы')).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{ArrowRight}');
    expect(item('svc-tracker')).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(item('Сервисы')).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(item('Сервисы')).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{End}');
    expect(item('Процессы')).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledWith('proc');
  });

  // Шеврон фокус не берёт: после нажатия клавиши снова у ряда, а свёрнутый
  // ряд-потомок, державший фокус, не роняет его в документ.
  it('keeps the keyboard on the row after a press on the chevron', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<Panel selectedId="svc" onOpen={onOpen} />);

    await user.click(item('Сервисы'));
    await user.click(screen.getByRole('button', { name: 'Свернуть «Архитектура»' }));
    expect(item('Архитектура')).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(item('Процессы')).toHaveFocus();
    await user.keyboard('{ArrowUp}{Enter}');
    expect(onOpen).toHaveBeenLastCalledWith('arch');
  });

  // Ряд с фокусом исчез снаружи (родителя свернули не его шевроном, страницу
  // убрали) — фокус не падает в документ, а уходит к ближайшему видимому предку.
  it('moves the focus to the nearest visible ancestor when the focused row goes away', async () => {
    const user = userEvent.setup();
    const deep: TreeItem[] = [
      {
        id: 'arch',
        label: 'Архитектура',
        children: [
          { id: 'svc', label: 'Сервисы', children: [{ id: 'trk', label: 'svc-tracker' }] },
        ],
      },
      { id: 'proc', label: 'Процессы' },
    ];
    const { rerender } = render(
      <Tree
        label="Страницы"
        items={deep}
        expandedIds={['arch', 'svc']}
        onToggle={() => undefined}
      />,
    );
    await user.click(item('svc-tracker'));
    expect(item('svc-tracker')).toHaveFocus();

    // Свернули «Сервисы» снаружи: svc-tracker ушёл — фокус на «Сервисы».
    rerender(
      <Tree label="Страницы" items={deep} expandedIds={['arch']} onToggle={() => undefined} />,
    );
    expect(item('Сервисы')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(item('Процессы')).toHaveFocus();

    // Страницу убрали из дерева — фокус на первом ряду.
    rerender(
      <Tree
        label="Страницы"
        items={[deep[0] as TreeItem]}
        expandedIds={['arch']}
        onToggle={() => undefined}
      />,
    );
    expect(item('Архитектура')).toHaveFocus();
  });

  it('opens a page on a press and toggles it with the chevron only', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<Panel onOpen={onOpen} />);

    await user.click(screen.getByRole('button', { name: 'Свернуть «Архитектура»' }));
    expect(screen.queryByRole('treeitem', { name: 'Сервисы' })).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();

    await user.click(item('Процессы'));
    expect(onOpen).toHaveBeenCalledWith('proc');
  });

  // Tab с ряда — на его «+»; у читателя «+» нет.
  it('reaches the «+» of the focused row with Tab and adds a child page', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const onOpen = vi.fn();
    const { rerender } = render(<Panel selectedId="arch" onAdd={onAdd} onOpen={onOpen} />);

    await user.click(screen.getByRole('button', { name: 'До' }));
    await user.tab();
    expect(item('Архитектура')).toHaveFocus();
    await user.tab();
    const add = screen.getByRole('button', { name: 'Новая страница внутри «Архитектура»' });
    expect(add).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onAdd).toHaveBeenCalledWith('arch');
    expect(onOpen).not.toHaveBeenCalled();

    rerender(<Panel selectedId="arch" />);
    expect(screen.queryByRole('button', { name: /Новая страница внутри/ })).toBeNull();
  });

  it('does not open a dimmed page and marks it disabled', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(
      <Panel
        items={[{ id: 'm', label: 'Перенос', disabled: true, note: 'Перемещаемая страница' }]}
        onOpen={onOpen}
        onAdd={() => undefined}
      />,
    );

    const row = item('Перенос');
    expect(row).toHaveAttribute('aria-disabled', 'true');
    // Пометка — описание ряда: её слышно, а не только видно.
    expect(row).toHaveAccessibleDescription('Перемещаемая страница');
    expect(within(row).queryByRole('button')).toBeNull();
    await user.click(row);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('adds a root page from the bottom of the panel', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(
      <Panel
        addRoot={{ label: '+ Страница', ariaLabel: 'Новая страница в корне пространства', onAdd }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Новая страница в корне пространства' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('shows the skeleton without the bottom while loading, and the failure with it', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const addRoot = { label: '+ Страница', onAdd: () => undefined };
    const { rerender, container } = render(
      <Panel status="loading" addRoot={addRoot} onRetry={onRetry} />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Загрузка страниц');
    expect(container.querySelectorAll(`.${treeClassNames.skeletonRow}`)).toHaveLength(7);
    expect(screen.queryByRole('tree')).toBeNull();
    expect(screen.queryByRole('button', { name: '+ Страница' })).toBeNull();

    rerender(<Panel status="error" addRoot={addRoot} onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Не удалось загрузить страницы');
    expect(screen.getByRole('button', { name: '+ Страница' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
