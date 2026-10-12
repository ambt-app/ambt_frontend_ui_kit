import { act, render, screen, within } from '@testing-library/react';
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

  // Фокус ушёл из дерева (щелчок по пустому месту) — исчезнувший ряд его назад
  // не тянет: двигается только остановка Tab.
  it('does not pull the focus back when it has already left the tree', async () => {
    const user = userEvent.setup();
    const pages: TreeItem[] = [
      { id: 'arch', label: 'Архитектура', children: [{ id: 'svc', label: 'Сервисы' }] },
    ];
    const { rerender } = render(
      <>
        <button type="button">Снаружи</button>
        <Tree label="Страницы" items={pages} expandedIds={['arch']} onToggle={() => undefined} />
      </>,
    );
    await user.click(item('Сервисы'));
    act(() => {
      (document.activeElement as HTMLElement).blur();
    });
    expect(document.body).toHaveFocus();

    rerender(
      <>
        <button type="button">Снаружи</button>
        <Tree label="Страницы" items={pages} expandedIds={[]} onToggle={() => undefined} />
      </>,
    );
    expect(document.body).toHaveFocus();
    expect(item('Архитектура')).toHaveAttribute('tabindex', '0');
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

/**
 * Живое обновление дерева и фокус (замечания ревью #104, #105): ряд исчезает
 * снаружи — свернули родителя, страницу убрали, перенесли, переименовали.
 * Фокус переносится в дереве, только если стоял на исчезнувшем ряду; ушедший
 * из дерева фокус обновление назад не тянет.
 */
describe('Tree (react) — live updates and the focus', () => {
  const PAGES: TreeItem[] = [
    {
      id: 'arch',
      label: 'Архитектура',
      children: [
        { id: 'svc', label: 'Сервисы', children: [{ id: 'trk', label: 'svc-tracker' }] },
        { id: 'adr', label: 'Решения' },
      ],
    },
    { id: 'proc', label: 'Процессы' },
  ];

  interface PageProps {
    items?: TreeItem[];
    expandedIds?: string[];
    status?: TreeProps['status'];
    onOpen?: (id: string) => void;
    onAdd?: (id: string) => void;
  }

  /** Страница вики: снаружи кнопка и поле ввода, рядом дерево. */
  const Page = ({
    items = PAGES,
    expandedIds = ['arch', 'svc'],
    status,
    onOpen,
    onAdd,
  }: PageProps) => (
    <>
      <input aria-label="Поиск" />
      <Tree
        label="Страницы"
        items={items}
        expandedIds={expandedIds}
        status={status}
        onToggle={() => undefined}
        onOpen={onOpen}
        onAdd={onAdd}
      />
      <button type="button">После</button>
    </>
  );

  const without = (id: string, list: readonly TreeItem[] = PAGES): TreeItem[] =>
    list
      .filter((page) => page.id !== id)
      .map((page) => (page.children ? { ...page, children: without(id, page.children) } : page));

  const stops = (): HTMLElement[] =>
    screen.getAllByRole('treeitem').filter((row) => row.getAttribute('tabindex') === '0');

  // Щелчок по пустому месту (или адресная строка): фокус на body.
  it('keeps the focus on the body when the row it left goes away', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const { rerender } = render(<Page onOpen={onOpen} />);
    await user.click(item('svc-tracker'));
    onOpen.mockClear();
    act(() => {
      (document.activeElement as HTMLElement).blur();
    });

    rerender(<Page items={without('trk')} onOpen={onOpen} />);
    expect(document.body).toHaveFocus();
    expect(stops()).toEqual([item('Сервисы')]);

    // Пробел и Enter без фокуса в дереве страницу не открывают.
    await user.keyboard('{Enter} ');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('leaves the focus in an outside field when the row it left goes away', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Page />);
    await user.click(item('svc-tracker'));
    await user.click(screen.getByRole('textbox', { name: 'Поиск' }));

    rerender(<Page expandedIds={['arch']} />);
    expect(screen.getByRole('textbox', { name: 'Поиск' })).toHaveFocus();
    expect(stops()).toEqual([item('Сервисы')]);
  });

  it('moves the focus from a removed focused row to its parent, keeping one Tab stop', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Page />);
    await user.click(item('svc-tracker'));

    rerender(<Page items={without('trk')} />);
    expect(item('Сервисы')).toHaveFocus();
    expect(stops()).toEqual([item('Сервисы')]);

    // Tab — вон из дерева одной остановкой, Shift+Tab — обратно на тот же ряд.
    await user.tab();
    expect(screen.getByRole('button', { name: 'После' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(item('Сервисы')).toHaveFocus();
  });

  it('moves the focus from the «+» of a removed row to its parent', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Page onAdd={() => undefined} />);
    await user.click(item('svc-tracker'));
    await user.tab();
    expect(screen.getByRole('button', { name: 'New page inside “svc-tracker”' })).toHaveFocus();

    rerender(<Page items={without('trk')} onAdd={() => undefined} />);
    expect(item('Сервисы')).toHaveFocus();
  });

  it('falls back to the first row when the removed focused row had no visible ancestor', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Page />);
    await user.click(item('Процессы'));

    // Последний ряд убрали — родителя нет: первый ряд.
    rerender(<Page items={without('proc')} />);
    expect(item('Архитектура')).toHaveFocus();

    // Первый ряд убрали вместе с поддеревом — снова первый оставшийся.
    rerender(<Page items={[{ id: 'proc', label: 'Процессы' }]} />);
    expect(item('Процессы')).toHaveFocus();
  });

  // Переименование и перенос под раскрытого родителя — тот же узел (ключ — id):
  // фокус остаётся на нём.
  it('keeps the focus on a renamed or moved row that stays visible', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Page />);
    await user.click(item('svc-tracker'));

    const renamed: TreeItem[] = [
      {
        id: 'arch',
        label: 'Архитектура',
        children: [
          { id: 'svc', label: 'Сервисы', children: [{ id: 'trk', label: 'svc-tracker v2' }] },
          { id: 'adr', label: 'Решения' },
        ],
      },
      { id: 'proc', label: 'Процессы' },
    ];
    rerender(<Page items={renamed} />);
    expect(item('svc-tracker v2')).toHaveFocus();

    const moved: TreeItem[] = [
      {
        id: 'arch',
        label: 'Архитектура',
        children: [
          { id: 'svc', label: 'Сервисы' },
          { id: 'adr', label: 'Решения' },
        ],
      },
      { id: 'proc', label: 'Процессы', children: [{ id: 'trk', label: 'svc-tracker v2' }] },
    ];
    rerender(<Page items={moved} expandedIds={['arch', 'proc']} />);
    expect(item('svc-tracker v2')).toHaveFocus();

    // Обратно под «Сервисы»: React переставляет соседей, а не сам ряд.
    rerender(<Page items={renamed} expandedIds={['arch', 'svc']} />);
    expect(item('svc-tracker v2')).toHaveFocus();

    // Снова вниз: теперь React переставляет сам ряд (`insertBefore`, в конец —
    // `appendChild`), а Chrome снимает с него фокус на body без `focusin`.
    // Фокус возвращает сам React после мутаций коммита (прежний активный узел
    // ещё в документе). jsdom фокус не снимает — повторяем Chrome вручную.
    const { appendChild, insertBefore } = Node.prototype;
    let blurred = 0;
    const blurMoved = (node: Node): void => {
      const active = document.activeElement;
      if (node.isConnected && active instanceof HTMLElement && node.contains(active)) {
        active.blur();
        blurred += 1;
      }
    };
    const append = vi.spyOn(Node.prototype, 'appendChild').mockImplementation(function <
      T extends Node,
    >(this: Node, node: T): T {
      blurMoved(node);
      return appendChild.call(this, node) as T;
    });
    const insert = vi.spyOn(Node.prototype, 'insertBefore').mockImplementation(function <
      T extends Node,
    >(this: Node, node: T, child: Node | null): T {
      blurMoved(node);
      return insertBefore.call(this, node, child) as T;
    });
    try {
      rerender(<Page items={moved} expandedIds={['arch', 'proc']} />);
    } finally {
      append.mockRestore();
      insert.mockRestore();
    }
    expect(blurred).toBe(1);
    expect(item('svc-tracker v2')).toHaveFocus();
  });

  // Перенос под свёрнутого родителя — ряд исчез, фокус уходит к прежнему предку.
  it('moves the focus to the old ancestor when the row moves under a collapsed page', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Page />);
    await user.click(item('svc-tracker'));

    const moved: TreeItem[] = [
      {
        id: 'arch',
        label: 'Архитектура',
        children: [
          { id: 'svc', label: 'Сервисы' },
          { id: 'adr', label: 'Решения' },
        ],
      },
      { id: 'proc', label: 'Процессы', children: [{ id: 'trk', label: 'svc-tracker' }] },
    ];
    rerender(<Page items={moved} />);
    expect(item('Сервисы')).toHaveFocus();
  });

  // Перечитывание заглушками (ревью #105): ряд с фокусом ушёл вместе с деревом —
  // фокус возвращается на него, когда ряды снова на экране.
  it('gives the focus back to its row after the tree reloads', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const { rerender } = render(<Page onOpen={onOpen} />);
    await user.click(item('Сервисы'));
    onOpen.mockClear();

    rerender(<Page status="loading" onOpen={onOpen} />);
    expect(screen.queryByRole('tree')).toBeNull();
    rerender(<Page status="error" onOpen={onOpen} />);
    rerender(<Page onOpen={onOpen} />);
    expect(item('Сервисы')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(item('svc-tracker')).toHaveFocus();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('gives the focus to the first row when the list came back without its row', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Page />);
    await user.click(item('Процессы'));

    rerender(<Page status="loading" items={[]} />);
    rerender(<Page items={without('proc')} />);
    expect(item('Архитектура')).toHaveFocus();
  });

  // Пока шла загрузка, человек ушёл сам — фокус в поле или нажатие мимо:
  // вернувшееся дерево фокус не крадёт.
  it('does not steal the focus back after the person moved on during a reload', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const { rerender } = render(<Page onOpen={onOpen} />);
    await user.click(item('Сервисы'));
    rerender(<Page status="loading" onOpen={onOpen} />);
    await user.click(screen.getByRole('textbox', { name: 'Поиск' }));
    rerender(<Page onOpen={onOpen} />);
    expect(screen.getByRole('textbox', { name: 'Поиск' })).toHaveFocus();

    await user.click(item('Сервисы'));
    rerender(<Page status="loading" onOpen={onOpen} />);
    // Нажатие по пустому месту: фокус и так на body, но ушёл человек.
    await user.pointer({ keys: '[MouseLeft]', target: document.body });
    rerender(<Page onOpen={onOpen} />);
    expect(document.body).toHaveFocus();
    onOpen.mockClear();
    await user.keyboard('{Enter} ');
    expect(onOpen).not.toHaveBeenCalled();
  });
});
