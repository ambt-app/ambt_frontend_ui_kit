import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  actionSheetClassNames,
  checkClassNames,
  MENU_SHEET_MEDIA_QUERY,
  type MenuAnchor,
  type MenuCloseReason,
  menuClassNames,
  popoverClassNames,
  popupClassNames,
  sheetClassNames,
} from '../../../core';
import { Button } from '../../Button';
import { Drawer } from '../../Drawer';
import { Separator } from '../../Separator';
import { Menu } from '../Menu';
import { MenuGroup } from '../MenuGroup';
import { MenuItem } from '../MenuItem';
import { useContextMenuPoint } from '../useContextMenuPoint';

/** Высота пункта в замере: jsdom раскладки не считает, все размеры нули. */
const ITEM_PX = 34;
/** Отступы панели сверху и снизу (прототип :801, 6 + 6). */
const PADDING_PX = 12;

/**
 * Полная высота панели — по числу пунктов в ней, как в браузере. Рамка jsdom
 * (у элемента без стилей он отдаёт 16px) вычитается: замер прибавит её обратно.
 */
const installPanelHeight = (): void => {
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
    configurable: true,
    get(this: HTMLElement) {
      if (!this.classList.contains(menuClassNames.panel)) {
        return 0;
      }
      const styles = getComputedStyle(this);
      const borders =
        Number.parseFloat(styles.borderTopWidth || '0') +
        Number.parseFloat(styles.borderBottomWidth || '0');
      return (
        this.querySelectorAll(
          '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]',
        ).length *
          ITEM_PX +
        PADDING_PX -
        borders
      );
    },
  });
};

const heightOf = (items: number): number => items * ITEM_PX + PADDING_PX;

/** Кнопка «⋯» 22×22 у правого края карточки (прототип :487). */
const makeAnchor = (top = 100, right = 422): HTMLButtonElement => {
  const anchor = document.createElement('button');
  anchor.type = 'button';
  anchor.textContent = '⋯';
  anchor.getBoundingClientRect = () =>
    ({ top, bottom: top + 22, left: right - 22, right, width: 22, height: 22 }) as DOMRect;
  document.body.append(anchor);
  return anchor;
};

/**
 * Якорь, который, как в браузере, после снятия с документа отдаёт нулевой
 * прямоугольник: трекер на 768 меняет дерево канбана целиком.
 */
const makeDetachableAnchor = (top = 100, right = 422): HTMLButtonElement => {
  const anchor = makeAnchor(top, right);
  const connected = anchor.getBoundingClientRect;
  anchor.getBoundingClientRect = () =>
    anchor.isConnected
      ? connected()
      : ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 } as DOMRect);
  return anchor;
};

/** `max-width: 767px` с подпиской: ширину окна можно перевести через 768 на ходу. */
const installSheetMedia = (initial: boolean): { set: (matches: boolean) => void } => {
  let current = initial;
  const listeners = new Set<() => void>();
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        get matches() {
          return query === MENU_SHEET_MEDIA_QUERY && current;
        },
        media: query,
        addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
      }) as unknown as MediaQueryList,
  );
  return {
    set: (matches) => {
      current = matches;
      act(() => {
        for (const listener of listeners) {
          listener();
        }
      });
    },
  };
};

/**
 * Браузер не ставит фокус в скрытое поддерево (`visibility: hidden`), jsdom —
 * ставит. Без этого переход фокуса в ещё не показанную панель не проверить.
 */
const refuseFocusWhileHidden = (): void => {
  const focus = HTMLElement.prototype.focus;
  vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (
    this: HTMLElement,
    options?: FocusOptions,
  ) {
    if (this.closest('[style*="visibility: hidden"]') === null) {
      focus.call(this, options);
    }
  });
};

/** `ResizeObserver` под рукой теста: jsdom его не реализует. */
const installResizeObserver = (): { notify: () => void } => {
  const observed = new Map<Element, ResizeObserverCallback>();
  class FakeResizeObserver {
    readonly callback: ResizeObserverCallback;
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
    }
    observe(target: Element): void {
      observed.set(target, this.callback);
    }
    unobserve(target: Element): void {
      observed.delete(target);
    }
    disconnect(): void {
      for (const [target, callback] of observed) {
        if (callback === this.callback) {
          observed.delete(target);
        }
      }
    }
  }
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  return {
    notify: () => {
      act(() => {
        for (const callback of observed.values()) {
          callback([], {} as ResizeObserver);
        }
      });
    },
  };
};

const panelOf = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`.${menuClassNames.panel}`);

const TASK_ITEMS = (
  <>
    <MenuItem>Открыть задачу</MenuItem>
    <MenuItem>Взять себе</MenuItem>
    <MenuItem submenu>Перенести в колонку</MenuItem>
    <MenuItem>Копировать ссылку</MenuItem>
    <Separator />
    <MenuItem disabled>В архив</MenuItem>
  </>
);

const renderMenu = (
  anchor: MenuAnchor | null,
  {
    children = TASK_ITEMS,
    onClose = vi.fn(),
    presentation,
  }: {
    children?: ReactNode;
    onClose?: (reason: MenuCloseReason) => void;
    presentation?: 'panel' | 'sheet';
  } = {},
) => {
  const ui = (content: ReactNode) => (
    <Menu
      open
      anchor={anchor}
      label="Действия с задачей"
      title="DEV-14 · Починить импорт"
      presentation={presentation}
      onClose={onClose}
    >
      {content}
    </Menu>
  );
  const view = render(ui(children));
  return { ...view, onClose, rerenderWith: (next: ReactNode) => view.rerender(ui(next)) };
};

/**
 * Меню задачи, как в трекере: подменю колонок подменяет список, «‹» возвращает,
 * выбор закрывает.
 */
const TaskMenu = ({
  anchor,
  onClose,
  presentation,
}: {
  anchor: MenuAnchor;
  onClose: () => void;
  presentation?: 'panel' | 'sheet';
}) => {
  const [sub, setSub] = useState(false);
  return (
    <Menu
      open
      anchor={anchor}
      presentation={presentation}
      label="Действия с задачей"
      title={sub ? 'Перенести в колонку' : 'DEV-14 · Починить импорт'}
      onBack={sub ? () => setSub(false) : undefined}
      backLabel="Назад"
      note={sub ? 'Ключ не меняется' : undefined}
      onClose={onClose}
    >
      {sub ? (
        <>
          <MenuItem key="todo" disabled>
            Бэклог · текущая
          </MenuItem>
          <MenuItem key="doing">В работе</MenuItem>
          <MenuItem key="done">Готово</MenuItem>
          <MenuItem key="review">Ревью</MenuItem>
          <MenuItem key="blocked">Заблокировано</MenuItem>
          <MenuItem key="later">Потом</MenuItem>
        </>
      ) : (
        <>
          <MenuItem key="open">Открыть задачу</MenuItem>
          <MenuItem key="move" submenu onClick={() => setSub(true)}>
            Перенести в колонку
          </MenuItem>
        </>
      )}
    </Menu>
  );
};

const setViewport = (width: number, height: number): void => {
  vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(width);
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(height);
};

describe('Menu (react)', () => {
  beforeEach(() => {
    installPanelHeight();
    setViewport(1280, 800);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
    document.body.innerHTML = '';
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollHeight');
  });

  it('renders a labelled menu with a header into the body', () => {
    renderMenu(makeAnchor());

    // С заголовком меню называется им (как `ActionSheet`), `label` — без него.
    const menu = screen.getByRole('menu', { name: 'DEV-14 · Починить импорт' });
    expect(menu.parentElement).toBe(document.body);
    expect(menu).toHaveClass(popoverClassNames.panel, menuClassNames.panel);
    expect(menu).not.toHaveClass(menuClassNames.panelToolbar);
    expect(menu.querySelector(`.${menuClassNames.title}`)).toHaveTextContent(
      'DEV-14 · Починить импорт',
    );
    expect(screen.getByRole('menuitem', { name: 'Открыть задачу' })).toHaveClass(
      popupClassNames.item,
    );
  });

  it('renders nothing while closed or without an anchor', () => {
    const { rerender } = render(
      <Menu open={false} anchor={makeAnchor()} label="Меню" onClose={vi.fn()}>
        {TASK_ITEMS}
      </Menu>,
    );
    expect(panelOf()).toBeNull();

    rerender(
      <Menu open anchor={null} label="Меню" onClose={vi.fn()}>
        {TASK_ITEMS}
      </Menu>,
    );
    expect(panelOf()).toBeNull();
  });

  describe('позиция', () => {
    // Прототип :2207–2208: правый край по «⋯», на 4 ниже.
    it('stands under the anchor with the right edges aligned', () => {
      renderMenu(makeAnchor(100, 422));
      const panel = panelOf() as HTMLElement;

      expect(panel.style.left).toBe(`${422 - 236}px`);
      expect(panel.style.top).toBe(`${122 + 4}px`);
      expect(panel.style.width).toBe('236px');
    });

    // Не влезает вниз — над якорем: низ панели на 4 выше него. Стиль — от
    // верхнего края, как `top:{{ cmT }}` прототипа (:801).
    it('flips above the anchor near the bottom edge', () => {
      renderMenu(makeAnchor(700, 422));
      const panel = panelOf() as HTMLElement;

      expect(panel.style.top).toBe(`${700 - 4 - heightOf(5)}px`);
      expect(panel.style.bottom).toBe('');
    });

    // Прототип :2216–2217: у правого края прижим к 8, у нижнего — низ на курсоре.
    it('stands at the point, pressed to the right and bottom edges', () => {
      renderMenu({ x: 1250, y: 760 });
      const panel = panelOf() as HTMLElement;

      expect(panel.style.left).toBe(`${1280 - 236 - 8}px`);
      expect(panel.style.top).toBe(`${760 - heightOf(5)}px`);
    });

    it('stands at the point with its top-left corner', () => {
      renderMenu({ x: 300, y: 200 });
      const panel = panelOf() as HTMLElement;

      expect(panel.style.left).toBe('300px');
      expect(panel.style.top).toBe('200px');
    });

    // Подменю вместо списка — другая высота: 5 пунктов от 600 влезают (600 + 182
    // ≤ 792), 6 — уже нет (600 + 216). Сторона остаётся (прототип :2368–2369):
    // панель сдвигается вверх ровно на выход за отступ, а не переворачивается.
    it('re-measures after the content changed', () => {
      const five = (
        <>
          {['a', 'b', 'c', 'd', 'e'].map((key) => (
            <MenuItem key={key}>{key}</MenuItem>
          ))}
        </>
      );
      const six = (
        <>
          {['a', 'b', 'c', 'd', 'e', 'f'].map((key) => (
            <MenuItem key={key}>{key}</MenuItem>
          ))}
        </>
      );
      const { rerenderWith } = renderMenu({ x: 300, y: 600 }, { children: five });
      expect(panelOf()?.style.top).toBe('600px');
      expect(600 + heightOf(5)).toBeLessThanOrEqual(792);

      rerenderWith(six);

      expect(panelOf()?.style.top).toBe(`${792 - heightOf(6)}px`);
    });

    // Ревью «прототип», 1: меню, раскрытое над курсором, от подменю покороче не
    // перепрыгивает под курсор — шапка с «‹» остаётся на месте.
    it('keeps the side and the header in place when the submenu is shorter', () => {
      const seven = (
        <>
          {['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((key) => (
            <MenuItem key={key}>{key}</MenuItem>
          ))}
        </>
      );
      const four = (
        <>
          {['h', 'i', 'j', 'k'].map((key) => (
            <MenuItem key={key}>{key}</MenuItem>
          ))}
        </>
      );
      const { rerenderWith } = renderMenu({ x: 300, y: 600 }, { children: seven });
      // 600 + 250 > 792 — над курсором: 350–600.
      expect(panelOf()?.style.top).toBe(`${600 - heightOf(7)}px`);

      rerenderWith(four);
      // 600 + 148 влезло бы вниз, но верх держится.
      expect(panelOf()?.style.top).toBe(`${600 - heightOf(7)}px`);

      rerenderWith(seven);
      expect(panelOf()?.style.top).toBe(`${600 - heightOf(7)}px`);
    });

    // Ревью «поведение», 4: дочерний компонент сам дозагрузил пункты — меню не
    // перерисовывалось, но панель перемеряется по своему размеру.
    it('re-measures when a child grew the panel without rendering the menu', () => {
      const observer = installResizeObserver();
      const boards = { grow: () => {} };
      const Boards = () => {
        const [count, setCount] = useState(2);
        boards.grow = () => setCount(12);
        return (
          <>
            {Array.from({ length: count }, (_, index) => `Доска ${index}`).map((name) => (
              <MenuItem key={name}>{name}</MenuItem>
            ))}
          </>
        );
      };
      renderMenu(makeAnchor(578, 422), { children: <Boards /> });
      // Два пункта: 604 + 80 влезают — вниз.
      expect(panelOf()?.style.top).toBe('604px');

      act(() => boards.grow());
      observer.notify();

      // 12 пунктов: 420px от 604 до отступа не достают — сдвиг вверх, сторона та же.
      expect(panelOf()?.style.top).toBe(`${792 - heightOf(12)}px`);
    });

    it('re-plans on window resize instead of closing', () => {
      const { onClose } = renderMenu({ x: 1000, y: 200 });
      expect(panelOf()?.style.left).toBe('1000px');

      setViewport(1100, 800);
      fireEvent(window, new Event('resize'));

      expect(panelOf()?.style.left).toBe(`${1100 - 236 - 8}px`);
      expect(onClose).not.toHaveBeenCalled();
    });

    // Ревью «поведение», 1: якорь сняли с документа (перемонтирование карточки),
    // а меню открыто — панель остаётся у него, а не уходит в угол (8, 4).
    it('keeps its place when the anchor left the document', () => {
      const anchor = makeDetachableAnchor(100, 422);
      const { rerenderWith } = renderMenu(anchor);
      expect(panelOf()?.style.left).toBe(`${422 - 236}px`);

      anchor.remove();
      rerenderWith(TASK_ITEMS);

      expect(panelOf()?.style.left).toBe(`${422 - 236}px`);
      expect(panelOf()?.style.top).toBe(`${122 + 4}px`);
    });

    // Лист на узком окне, окно расширили: трекер сменил дерево, старой «⋯» в
    // документе нет, а меню стало панелью — у того места, где «⋯» была.
    it('becomes a panel at the old anchor after the page swapped its tree at 768', () => {
      const media = installSheetMedia(true);
      const anchor = makeDetachableAnchor(100, 422);
      renderMenu(anchor);
      expect(panelOf()).toBeNull();

      anchor.remove();
      media.set(false);

      expect(panelOf()?.style.left).toBe(`${422 - 236}px`);
      expect(panelOf()?.style.top).toBe(`${122 + 4}px`);
    });

    // Модалка — верхний слой, из `body` меню было бы не видно.
    it('stays inside the dialog that holds the anchor', () => {
      const dialog = document.createElement('dialog');
      document.body.append(dialog);
      const anchor = makeAnchor();
      dialog.append(anchor);

      renderMenu(anchor);

      expect(panelOf()?.parentElement).toBe(dialog);
    });

    // Перехватчика нет: в верхний слой поднимается сама панель.
    it('raises the panel itself into the top layer', () => {
      const showPopover = vi.fn();
      Object.defineProperty(HTMLElement.prototype, 'showPopover', {
        configurable: true,
        value: showPopover,
      });
      try {
        renderMenu(makeAnchor());

        expect(panelOf()).toHaveAttribute('popover', 'manual');
        expect(showPopover).toHaveBeenCalled();
      } finally {
        Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
      }
    });
  });

  describe('закрытие', () => {
    // Прототип :1916: без перехватчика щелчок мимо закрывает и доходит до того,
    // что под ним.
    it('closes on a press outside and lets the click reach the element under it', async () => {
      const user = userEvent.setup();
      const neighbour = vi.fn();
      const card = document.createElement('button');
      card.textContent = 'Соседняя карточка';
      card.addEventListener('click', neighbour);
      document.body.append(card);
      const { onClose } = renderMenu(makeAnchor());

      expect(document.querySelector(`.${popoverClassNames.layer}`)).toBeNull();
      await user.click(card);

      expect(onClose).toHaveBeenCalledWith('outside');
      expect(neighbour).toHaveBeenCalledTimes(1);
    });

    // Правый клик по соседней карточке: нажатие закрывает, `contextmenu` доходит
    // до карточки и не отменён — потребитель откроет меню у неё.
    it('lets a right click through to the neighbour card', () => {
      const card = document.createElement('div');
      const onContextMenu = vi.fn();
      card.addEventListener('contextmenu', onContextMenu);
      document.body.append(card);
      const { onClose } = renderMenu({ x: 300, y: 200 });

      const pressed = fireEvent.mouseDown(card, { button: 2 });
      const opened = fireEvent.contextMenu(card);

      expect(onClose).toHaveBeenCalledWith('outside');
      expect(pressed).toBe(true);
      expect(opened).toBe(true);
      expect(onContextMenu).toHaveBeenCalledTimes(1);
    });

    // «⋯» переключает меню своим щелчком; закрой нажатие — щелчок открыл бы заново.
    it('keeps the menu open on a press on its own anchor', () => {
      const anchor = makeAnchor();
      const { onClose } = renderMenu(anchor);

      fireEvent.mouseDown(anchor);
      fireEvent.mouseDown(screen.getByRole('menuitem', { name: 'Открыть задачу' }));

      expect(onClose).not.toHaveBeenCalled();
    });

    it('closes on Escape and marks the key handled', () => {
      const { onClose } = renderMenu({ x: 300, y: 200 });

      const notPrevented = fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(onClose).toHaveBeenCalledWith('escape');
      expect(notPrevented).toBe(false);
    });

    // Ревью «поведение», 5: меню доски открыто, с клавиатуры открыли меню задачи
    // — Esc закрывает последнее и отдаёт фокус его «⋯», следующий Esc — первое.
    it('gives Escape to the menu opened last', () => {
      const board = makeAnchor(40, 1200);
      const task = makeAnchor(300, 422);
      const onBoardClose = vi.fn();
      const onTaskClose = vi.fn();
      const ui = (taskOpen: boolean) => (
        <>
          <Menu open anchor={board} label="Действия с доской" onClose={onBoardClose}>
            <MenuItem>Переименовать доску</MenuItem>
          </Menu>
          <Menu open={taskOpen} anchor={task} label="Действия с задачей" onClose={onTaskClose}>
            <MenuItem>Открыть задачу</MenuItem>
          </Menu>
        </>
      );
      const { rerender } = render(ui(false));
      rerender(ui(true));

      fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(onTaskClose).toHaveBeenCalledWith('escape');
      expect(onBoardClose).not.toHaveBeenCalled();
      expect(task).toHaveFocus();

      rerender(ui(false));
      fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(onBoardClose).toHaveBeenCalledWith('escape');
      expect(board).toHaveFocus();
    });

    // Шторка слушает документ во всплытии и пропускает обработанный Esc.
    it('takes the first Escape inside a Drawer', async () => {
      const user = userEvent.setup();
      const onDrawerClose = vi.fn();
      const InDrawer = () => {
        const [anchor, setAnchor] = useState<HTMLElement | null>(null);
        return (
          <Drawer open title="Задача" closeLabel="Закрыть" onClose={onDrawerClose}>
            <button type="button" onClick={(event) => setAnchor(event.currentTarget)}>
              ⋯
            </button>
            <Menu
              open={anchor !== null}
              anchor={anchor}
              label="Действия"
              onClose={() => setAnchor(null)}
            >
              <MenuItem>Открыть</MenuItem>
            </Menu>
          </Drawer>
        );
      };
      render(<InDrawer />);
      await user.click(screen.getByRole('button', { name: '⋯' }));

      await user.keyboard('{Escape}');
      expect(panelOf()).toBeNull();
      expect(onDrawerClose).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      expect(onDrawerClose).toHaveBeenCalledTimes(1);
    });

    // Прототип :1924: страница уехала — панель в координатах окна за ней не
    // поедет. Прокрутка в самой панели меню не закрывает.
    it('closes on a page scroll but not on a scroll inside the panel', () => {
      const { onClose } = renderMenu(makeAnchor());

      fireEvent.scroll(panelOf() as HTMLElement);
      expect(onClose).not.toHaveBeenCalled();

      fireEvent.scroll(document);
      expect(onClose).toHaveBeenCalledWith('scroll');
    });

    // Щелчок доходит до панели после пункта: действие успевает до закрытия.
    it('closes on an item after its own handler', async () => {
      const user = userEvent.setup();
      const calls: string[] = [];
      renderMenu(makeAnchor(), {
        onClose: (reason) => calls.push(`close:${reason}`),
        children: <MenuItem onClick={() => calls.push('item')}>Копировать ссылку</MenuItem>,
      });

      await user.click(screen.getByRole('menuitem', { name: 'Копировать ссылку' }));

      expect(calls).toStrictEqual(['item', 'close:select']);
    });

    it('does not close on a submenu item, a disabled item or the back button', async () => {
      const user = userEvent.setup();
      const onBack = vi.fn();
      const onClose = vi.fn();
      const onArchive = vi.fn();
      render(
        <Menu open anchor={{ x: 10, y: 10 }} label="Меню" onBack={onBack} onClose={onClose}>
          <MenuItem submenu>Перенести в колонку</MenuItem>
          <MenuItem disabled onClick={onArchive}>
            В архив
          </MenuItem>
        </Menu>,
      );

      await user.click(screen.getByRole('menuitem', { name: 'Перенести в колонку' }));
      await user.click(screen.getByRole('menuitem', { name: 'В архив' }));
      await user.click(screen.getByRole('menuitem', { name: 'Back' }));

      expect(onBack).toHaveBeenCalledTimes(1);
      // Погашенный пункт щелчок получает (`aria-disabled`, а не `disabled`), но
      // обработчик не зовётся.
      expect(onArchive).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });

    // Правый клик внутри открытой панели — не системное меню браузера.
    it('suppresses the browser context menu inside the panel', () => {
      renderMenu({ x: 300, y: 200 });

      expect(fireEvent.contextMenu(screen.getByRole('menuitem', { name: 'Взять себе' }))).toBe(
        false,
      );
    });
  });

  describe('клавиатура', () => {
    // Перенос меню трекера (Menu.tsx:145–151): фокус на первый доступный пункт.
    it('focuses the first enabled item when opened at an anchor', () => {
      renderMenu(makeAnchor());

      expect(screen.getByRole('menuitem', { name: 'Открыть задачу' })).toHaveFocus();
    });

    // Menu.tsx:153–166: ↑↓ по кругу. Погашенный «В архив» в обходе (решение
    // владельца 14.09, WAI-ARIA APG). Прежде тест закреплял обратное — ↑ с первого
    // пункта вёл на «Копировать ссылку», мимо «В архив»: так пропускало погашенные
    // меню трекера (Menu.tsx:158), и перенос это повторял.
    it('cycles the arrows through every item at an anchor, a disabled one included', async () => {
      const user = userEvent.setup();
      renderMenu(makeAnchor());

      await user.keyboard('{ArrowUp}');
      expect(screen.getByRole('menuitem', { name: 'В архив' })).toHaveFocus();

      await user.keyboard('{ArrowUp}');
      expect(screen.getByRole('menuitem', { name: 'Копировать ссылку' })).toHaveFocus();

      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(screen.getByRole('menuitem', { name: 'Открыть задачу' })).toHaveFocus();

      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(screen.getByRole('menuitem', { name: 'Перенести в колонку' })).toHaveFocus();
    });

    // Скринридер читает погашенный пункт «недоступно» (`aria-disabled`), фокус на
    // нём стоит, а Enter, пробел и щелчок его не выбирают и меню не закрывают.
    it.each(['panel', 'sheet'] as const)(
      'lands on a disabled item in the %s and never chooses it',
      async (presentation) => {
        const user = userEvent.setup();
        const onArchive = vi.fn();
        const onClose = vi.fn();
        render(
          <Menu
            open
            anchor={makeAnchor()}
            label="Действия с задачей"
            presentation={presentation}
            onClose={onClose}
          >
            <MenuItem>Открыть задачу</MenuItem>
            <MenuItem disabled onClick={onArchive}>
              В архив
            </MenuItem>
          </Menu>,
        );

        await user.keyboard('{ArrowDown}');
        const archive = screen.getByRole('menuitem', { name: 'В архив' });
        expect(archive).toHaveFocus();
        expect(archive).toHaveAttribute('aria-disabled', 'true');
        // Нативного `disabled` нет — иначе фокус на пункт не встал бы.
        expect(archive).not.toBeDisabled();

        await user.keyboard('{Enter}');
        await user.keyboard(' ');
        await user.click(archive);

        expect(onArchive).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('menu')).toBeInTheDocument();
        expect(archive).toHaveFocus();
      },
    );

    // Menu.tsx:179–186: Esc возвращает фокус на «⋯».
    it('returns the focus to the anchor on Escape', async () => {
      const user = userEvent.setup();
      const anchor = makeAnchor();
      renderMenu(anchor);

      await user.keyboard('{Escape}');

      expect(anchor).toHaveFocus();
    });

    // Ревью «доступность», 2: Enter на пункте закрывает меню, и фокус
    // возвращается на «⋯», а не падает в `body` (как у `Popover` кита).
    it('returns the focus to the anchor after an item was chosen', async () => {
      const user = userEvent.setup();
      const anchor = makeAnchor();
      const Host = () => {
        const [open, setOpen] = useState(true);
        return (
          <Menu
            open={open}
            anchor={anchor}
            label="Действия с задачей"
            onClose={() => setOpen(false)}
          >
            <MenuItem>Копировать ссылку</MenuItem>
          </Menu>
        );
      };
      render(<Host />);
      expect(screen.getByRole('menuitem', { name: 'Копировать ссылку' })).toHaveFocus();

      await user.keyboard('{Enter}');

      expect(panelOf()).toBeNull();
      expect(anchor).toHaveFocus();
    });

    // Фокус, который увёл сам пункт (поле модалки переименования), не отнимается.
    it('leaves the focus where the chosen item moved it', async () => {
      const user = userEvent.setup();
      const anchor = makeAnchor();
      const field = document.createElement('input');
      document.body.append(field);
      const Host = () => {
        const [open, setOpen] = useState(true);
        return (
          <Menu
            open={open}
            anchor={anchor}
            label="Действия с доской"
            onClose={() => setOpen(false)}
          >
            <MenuItem onClick={() => field.focus()}>Переименовать доску</MenuItem>
          </Menu>
        );
      };
      render(<Host />);

      await user.keyboard('{Enter}');

      expect(panelOf()).toBeNull();
      expect(field).toHaveFocus();
    });

    // Снятому с документа якорю фокус не отдать: Esc только закрывает.
    it('does not focus an anchor that left the document on Escape', () => {
      const anchor = makeDetachableAnchor();
      const { onClose } = renderMenu(anchor);
      anchor.remove();
      const focus = vi.spyOn(anchor, 'focus');

      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(onClose).toHaveBeenCalledWith('escape');
      expect(focus).not.toHaveBeenCalled();
    });

    // Решение владельца 14.09: у меню в точке клавиатуры нет.
    it('neither moves the focus nor takes the arrows at a point', async () => {
      const user = userEvent.setup();
      const field = document.createElement('input');
      document.body.append(field);
      field.focus();
      renderMenu({ x: 300, y: 200 });

      expect(field).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(field).toHaveFocus();

      field.blur();
      const notPrevented = fireEvent.keyDown(document.body, { key: 'ArrowDown' });
      expect(notPrevented).toBe(true);
      expect(document.body).toHaveFocus();
    });

    // Подменю подменяет пункты — фокус с ушедшего пункта встаёт на первый
    // доступный пункт подменю, а не остаётся в `body`. Стрелка вверх идёт через
    // погашенную текущую колонку к «‹»: прежде тест закреплял переход прямо на
    // «‹» — погашенные пункты тогда из обхода выпадали.
    it('moves the focus into the submenu that replaced the items', async () => {
      const user = userEvent.setup();
      render(<TaskMenu anchor={makeAnchor()} onClose={vi.fn()} />);

      await user.keyboard('{ArrowDown}{Enter}');

      expect(screen.getByRole('menuitem', { name: 'В работе' })).toHaveFocus();
      await user.keyboard('{ArrowUp}');
      expect(screen.getByRole('menuitem', { name: 'Бэклог · текущая' })).toHaveFocus();
      await user.keyboard('{ArrowUp}');
      expect(screen.getByRole('menuitem', { name: 'Назад' })).toHaveFocus();
    });
  });

  describe('подменю на месте', () => {
    it('swaps the content with a back button, a note and a new height', async () => {
      const user = userEvent.setup();
      render(<TaskMenu anchor={{ x: 300, y: 600 }} onClose={vi.fn()} />);
      expect(panelOf()?.style.top).toBe('600px');

      await user.click(screen.getByRole('menuitem', { name: 'Перенести в колонку' }));

      const panel = panelOf() as HTMLElement;
      expect(panel.querySelector(`.${menuClassNames.title}`)).toHaveTextContent(
        'Перенести в колонку',
      );
      expect(panel.querySelector(`.${menuClassNames.note}`)).toHaveTextContent('Ключ не меняется');
      expect(screen.getByRole('menu')).toHaveAccessibleDescription('Ключ не меняется');
      // Шесть колонок и «‹»: 7 × 34 + 12 = 250, от 600 до отступа не достаёт —
      // сдвиг вверх на выход за край, сторона та же.
      expect(panel.style.top).toBe(`${792 - 250}px`);

      await user.click(screen.getByRole('menuitem', { name: 'Назад' }));
      expect(screen.getByRole('menuitem', { name: 'Открыть задачу' })).toBeInTheDocument();
      expect(panelOf()?.style.top).toBe('600px');
    });

    // Ревью «доступность», 1: имя меню — заголовок. В подменю оно меняется, в
    // панели так же, как в листе, а пояснение описывает меню.
    it.each(['panel', 'sheet'] as const)(
      'renames the %s after the submenu swapped the content',
      async (presentation) => {
        const user = userEvent.setup();
        render(<TaskMenu anchor={makeAnchor()} onClose={vi.fn()} presentation={presentation} />);
        expect(screen.getByRole('menu')).toHaveAccessibleName('DEV-14 · Починить импорт');

        await user.click(screen.getByRole('menuitem', { name: 'Перенести в колонку' }));

        expect(screen.getByRole('menu')).toHaveAccessibleName('Перенести в колонку');
        expect(screen.getByRole('menu')).toHaveAccessibleDescription('Ключ не меняется');
      },
    );

    it('names an untitled menu by its label', () => {
      render(
        <Menu open anchor={{ x: 10, y: 10 }} label="Фильтр по исполнителю" onClose={vi.fn()}>
          <MenuItem>Все</MenuItem>
        </Menu>,
      );

      expect(screen.getByRole('menu')).toHaveAccessibleName('Фильтр по исполнителю');
    });

    it('marks a submenu item for assistive tech and draws the chevron', () => {
      renderMenu(makeAnchor());
      const item = screen.getByRole('menuitem', { name: 'Перенести в колонку' });

      expect(item).toHaveAttribute('aria-haspopup', 'menu');
      expect(item).toHaveAttribute('aria-expanded', 'false');
      expect(item.querySelector(`.${menuClassNames.chevron}`)).not.toBeNull();
    });
  });

  describe('облик toolbar (прототип :450, :440)', () => {
    /** Кнопка «Ещё ▾» в шапке доски (прототип :448), 36px высотой. */
    const makeMoreButton = (): HTMLButtonElement => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Ещё ▾';
      button.getBoundingClientRect = () =>
        ({ top: 60, bottom: 96, left: 1180, right: 1256, width: 76, height: 36 }) as DOMRect;
      document.body.append(button);
      return button;
    };

    /** Меню доски «Ещё ▾» (:451–455). */
    const BoardMore = ({
      anchor,
      presentation,
      onBack,
      onClose = vi.fn(),
    }: {
      anchor: MenuAnchor;
      presentation?: 'panel' | 'sheet';
      onBack?: () => void;
      onClose?: (reason: MenuCloseReason) => void;
    }) => (
      <Menu
        open
        anchor={anchor}
        variant="toolbar"
        label="Действия с доской"
        title="Доска «Разработка»"
        presentation={presentation}
        onBack={onBack}
        backLabel="Назад"
        onClose={onClose}
      >
        <MenuItem>Переименовать доску</MenuItem>
        <MenuItem>Участники продукта</MenuItem>
        <MenuItem>Колонки доски</MenuItem>
        <MenuItem>Копировать ссылку</MenuItem>
        <MenuItem tone="danger">Архивировать доску</MenuItem>
      </Menu>
    );

    // :450 — `min-width:210px` без `box-sizing`, `top:calc(100% + 6px)`, `right:0`;
    // поверхность --surface без появления — модификатор (styles.test.ts). jsdom
    // стилей кита не грузит, поэтому поле 6 и рамка 1px панели (styles.scss
    // Popover и Menu) поставлены здесь: 210 содержимого + 12 + 2 = 224 снаружи.
    it('stands under the button at 210px of content with the toolbar surface', () => {
      const surface = document.createElement('style');
      surface.textContent = `.${popoverClassNames.panel}.${menuClassNames.panel} { padding: 6px; border: 1px solid; }`;
      document.body.append(surface);
      render(<BoardMore anchor={makeMoreButton()} />);
      const panel = panelOf() as HTMLElement;

      expect(panel).toHaveClass(
        popoverClassNames.panel,
        menuClassNames.panel,
        menuClassNames.panelToolbar,
      );
      expect(panel.style.width).toBe('224px');
      expect(panel.style.left).toBe(`${1256 - 224}px`);
      expect(panel.style.top).toBe(`${96 + 6}px`);
    });

    // CH-10.5.3: «⋯» шапки списка чата — 260 снаружи при любых полях и рамке; оформление
    // то же, что у toolbar.
    it('stands under the button at 260px outside with variant toolbar-wide', () => {
      const surface = document.createElement('style');
      surface.textContent = `.${popoverClassNames.panel}.${menuClassNames.panel} { padding: 6px; border: 1px solid; }`;
      document.body.append(surface);
      render(
        <Menu
          open
          anchor={makeMoreButton()}
          variant="toolbar-wide"
          label="Действия со списком"
          onClose={vi.fn()}
        >
          <MenuItem keyLabel="⇧Esc">Отметить всё прочитанным</MenuItem>
        </Menu>,
      );
      const panel = panelOf() as HTMLElement;

      expect(panel).toHaveClass(menuClassNames.panelToolbar);
      expect(panel.style.width).toBe('260px');
      expect(panel.style.left).toBe(`${1256 - 260}px`);
      expect(panel.style.top).toBe(`${96 + 6}px`);
    });

    // AMBT-686: align="start" — левый край панели по левому краю якоря (кадр CH-10.5.3).
    it('puts the left edge on the anchor with align start and keeps the right one by default', () => {
      const header = document.createElement('div');
      header.getBoundingClientRect = () =>
        ({ top: 60, bottom: 96, left: 212, right: 600, width: 388, height: 36 }) as DOMRect;
      document.body.append(header);
      const first = render(
        <Menu open anchor={header} variant="toolbar-wide" align="start" label="A" onClose={vi.fn()}>
          <MenuItem>Один</MenuItem>
        </Menu>,
      );

      expect((panelOf() as HTMLElement).style.left).toBe('212px');
      first.unmount();

      render(
        <Menu open anchor={header} variant="toolbar-wide" label="A" onClose={vi.fn()}>
          <MenuItem>Один</MenuItem>
        </Menu>,
      );
      expect((panelOf() as HTMLElement).style.left).toBe(`${600 - 260}px`);
    });

    // AMBT-686: повторный замер (смена размера панели, ресайз окна) держит align. Итог тот же и
    // без align в перезамере — следующий рендер вернул бы панель, — поэтому смотрим на каждую запись
    // стиля: панель не должна хоть на кадр встать правым краем по якорю (600 − 260 = 340).
    describe('повторный замер держит align start (AMBT-686)', () => {
      const mountStart = () => {
        const observer = installResizeObserver();
        const header = document.createElement('div');
        header.getBoundingClientRect = () =>
          ({ top: 60, bottom: 96, left: 212, right: 600, width: 388, height: 36 }) as DOMRect;
        document.body.append(header);
        render(
          <Menu
            open
            anchor={header}
            variant="toolbar-wide"
            align="start"
            label="A"
            onClose={vi.fn()}
          >
            <MenuItem>Один</MenuItem>
          </Menu>,
        );
        const panel = panelOf() as HTMLElement;
        expect(panel.style.left).toBe('212px');
        const seen: string[] = [];
        const watcher = new MutationObserver((records) => {
          for (const record of records) {
            seen.push(record.oldValue ?? '');
          }
          seen.push(panel.getAttribute('style') ?? '');
        });
        watcher.observe(panel, {
          attributes: true,
          attributeFilter: ['style'],
          attributeOldValue: true,
        });
        return { observer, panel, watcher, seen };
      };

      it('on a size change of the panel', async () => {
        const { observer, panel, watcher, seen } = mountStart();

        act(() => observer.notify());
        await Promise.resolve();
        watcher.disconnect();

        expect(panel.style.left).toBe('212px');
        expect(seen.filter((style) => style.includes('left: 340px'))).toEqual([]);
      });

      it('on a window resize', async () => {
        const { panel, watcher, seen } = mountStart();

        setViewport(1100, 800);
        fireEvent(window, new Event('resize'));
        await Promise.resolve();
        watcher.disconnect();

        expect(panel.style.left).toBe('212px');
        expect(seen.filter((style) => style.includes('left: 340px'))).toEqual([]);
      });
    });

    // AMBT-686: alignTo — позиция по краям блока, а «внутри» и фокус остаются за кнопкой.
    describe('alignTo', () => {
      const mountAligned = () => {
        const block = document.createElement('div');
        block.getBoundingClientRect = () =>
          ({ top: 40, bottom: 120, left: 212, right: 600, width: 388, height: 80 }) as DOMRect;
        const button = document.createElement('button');
        button.getBoundingClientRect = () =>
          ({ top: 60, bottom: 96, left: 560, right: 590, width: 30, height: 36 }) as DOMRect;
        block.append(button);
        const sibling = document.createElement('button');
        block.append(sibling);
        document.body.append(block);
        const onClose = vi.fn();
        render(
          <Menu
            open
            anchor={button}
            alignTo={block}
            variant="toolbar-wide"
            align="start"
            label="A"
            onClose={onClose}
          >
            <MenuItem>Один</MenuItem>
          </Menu>,
        );
        return { block, button, sibling, onClose };
      };

      it('stands on the left edge of the block under the button', () => {
        mountAligned();

        expect((panelOf() as HTMLElement).style.left).toBe('212px');
        expect((panelOf() as HTMLElement).style.top).toBe(`${96 + 6}px`);
      });

      it('closes on a press on the block around the anchor, but not on the anchor', () => {
        const { button, sibling, onClose } = mountAligned();

        fireEvent.mouseDown(button);
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.mouseDown(sibling);
        expect(onClose).toHaveBeenCalledWith('outside');
      });

      // Итог тот же и без alignTo в перезамере (следующий рендер вернул бы панель), поэтому смотрим
      // на каждую запись стиля: панель не встаёт хоть на кадр по краю кнопки.
      it('keeps the block edge when the panel size changes', async () => {
        const observer = installResizeObserver();
        mountAligned();
        const panel = panelOf() as HTMLElement;
        const seen: string[] = [];
        const watcher = new MutationObserver((records) => {
          for (const record of records) {
            seen.push(record.oldValue ?? '');
          }
          seen.push(panel.getAttribute('style') ?? '');
        });
        watcher.observe(panel, {
          attributes: true,
          attributeFilter: ['style'],
          attributeOldValue: true,
        });

        act(() => observer.notify());
        await Promise.resolve();
        watcher.disconnect();

        expect(panel.style.left).toBe('212px');
        expect(seen.filter((style) => style !== '' && !style.includes('left: 212px'))).toEqual([]);
      });

      it('returns the focus to the button on Escape, not to the block', async () => {
        const user = userEvent.setup();
        const { button } = mountAligned();

        await user.keyboard('{Escape}');

        expect(button).toHaveFocus();
      });
    });

    // 375: лист снизу выравнивания не имеет — align на него не действует.
    it('does not move the sheet with align start', () => {
      const header = document.createElement('div');
      header.getBoundingClientRect = () =>
        ({ top: 60, bottom: 96, left: 212, right: 600, width: 388, height: 36 }) as DOMRect;
      document.body.append(header);
      render(
        <Menu
          open
          anchor={header}
          variant="toolbar-wide"
          align="start"
          presentation="sheet"
          label="A"
          onClose={vi.fn()}
        >
          <MenuItem>Один</MenuItem>
        </Menu>,
      );

      expect(document.querySelector(`.${menuClassNames.sheetLayer}`)).not.toBeNull();
      expect(panelOf()).toBeNull();
    });

    // Заголовка в панели нет (:450): чьё меню, говорит кнопка. Имя — `label`.
    it('draws no title in the panel and names the menu by its label', () => {
      render(<BoardMore anchor={makeMoreButton()} />);
      const panel = panelOf() as HTMLElement;

      expect(panel.querySelector(`.${menuClassNames.header}`)).toBeNull();
      expect(screen.queryByText('Доска «Разработка»')).toBeNull();
      expect(screen.getByRole('menu')).toHaveAccessibleName('Действия с доской');
    });

    // Лист на узком экране заголовок рисует (:1381): кнопки там не видно.
    it('shows the title in the sheet', () => {
      render(<BoardMore anchor={makeMoreButton()} presentation="sheet" />);

      expect(screen.getByRole('menu')).toHaveAccessibleName('Доска «Разработка»');
      expect(screen.getByText('Доска «Разработка»')).toHaveClass(actionSheetClassNames.title);
      expect(document.querySelector(`.${menuClassNames.panelToolbar}`)).toBeNull();
    });

    // Шапка остаётся ради «‹»: без неё из подменю мышью не вернуться.
    it('keeps the back button of a submenu without the title', async () => {
      const user = userEvent.setup();
      const onBack = vi.fn();
      render(<BoardMore anchor={{ x: 300, y: 200 }} onBack={onBack} />);
      const panel = panelOf() as HTMLElement;

      expect(panel.querySelector(`.${menuClassNames.header}`)).not.toBeNull();
      expect(panel.querySelector(`.${menuClassNames.title}`)).toBeNull();
      // Заголовок не нарисован и в подменю — имя по-прежнему `label`.
      expect(panel).toHaveAccessibleName('Действия с доской');
      await user.click(screen.getByRole('menuitem', { name: 'Назад' }));
      expect(onBack).toHaveBeenCalledTimes(1);
    });

    // Поведение у обликов общее: фокус на первый пункт, стрелки, Esc — на кнопку.
    it('keeps the anchor keyboard of the role', async () => {
      const user = userEvent.setup();
      const button = makeMoreButton();
      const onClose = vi.fn();
      render(<BoardMore anchor={button} onClose={onClose} />);

      expect(screen.getByRole('menuitem', { name: 'Переименовать доску' })).toHaveFocus();
      await user.keyboard('{ArrowUp}');
      expect(screen.getByRole('menuitem', { name: 'Архивировать доску' })).toHaveFocus();
      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledWith('escape');
      expect(button).toHaveFocus();
    });
  });

  describe('лист снизу', () => {
    it('draws an action sheet with the title, items, back and note', async () => {
      const user = userEvent.setup();
      const onBack = vi.fn();
      const onClose = vi.fn();
      render(
        <Menu
          open
          anchor={makeAnchor()}
          label="Действия с задачей"
          title="Перенести на доску"
          onBack={onBack}
          backLabel="Назад"
          note="Ключ не меняется"
          presentation="sheet"
          onClose={onClose}
        >
          <MenuItem>OPS · Операции</MenuItem>
        </Menu>,
      );

      // Пункты — в списке с ролью внутри листа `ActionSheet`; ручка-кнопка и
      // заголовок — над списком, вне роли (L3-24g).
      const sheet = screen.getByRole('menu', { name: 'Перенести на доску' });
      expect(sheet).toHaveClass(menuClassNames.sheetList);
      expect(sheet.parentElement).toHaveClass(actionSheetClassNames.root);
      expect(sheet.querySelector('button:not([role])')).toBeNull();
      const handle = screen.getByRole('button', { name: 'Expand' });
      expect(handle).toHaveAttribute('aria-expanded', 'false');
      expect(sheet.contains(handle)).toBe(false);
      expect(panelOf()).toBeNull();
      expect(screen.getByRole('menuitem', { name: 'OPS · Операции' })).toHaveClass(
        actionSheetClassNames.item,
      );
      expect(document.querySelector(`.${menuClassNames.sheetNote}`)).toHaveTextContent(
        'Ключ не меняется',
      );

      await user.click(screen.getByRole('menuitem', { name: 'Назад' }));
      expect(onBack).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();

      // Лист от карточки не зависит — прокрутка его не закрывает (прототип :1924).
      fireEvent.scroll(document);
      expect(onClose).not.toHaveBeenCalled();

      // Ревью «прототип», 4: у затемнения нет `stopDD` (:1393) — закрывает уже
      // нажатие, в том числе правой кнопкой (`_ddDoc`, :1916).
      const backdrop = screen.getByRole('button', { name: 'Close' });
      fireEvent.mouseDown(backdrop, { button: 2 });
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenLastCalledWith('outside');

      // С клавиатуры затемнение — кнопка «закрыть»: щелчок без нажатия.
      fireEvent.click(backdrop);
      expect(onClose).toHaveBeenCalledTimes(2);
      expect(onClose).toHaveBeenLastCalledWith('outside');
    });

    // По умолчанию вид решает ширина окна: `max-width: 767px` (прототип :1911).
    it('turns into a sheet on a narrow window by itself', () => {
      vi.spyOn(window, 'matchMedia').mockImplementation(
        (query: string) =>
          ({
            matches: query === MENU_SHEET_MEDIA_QUERY,
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
          }) as unknown as MediaQueryList,
      );
      renderMenu(makeAnchor());

      expect(panelOf()).toBeNull();
      expect(document.querySelector(`.${menuClassNames.sheetLayer}`)).not.toBeNull();
      expect(screen.getByRole('menuitem', { name: 'Открыть задачу' })).toHaveClass(
        actionSheetClassNames.item,
      );
    });

    // Ревью «поведение», 2: Enter на «⋯» в узком окне, окно расширили — фокус
    // переходит на первый пункт панели, а не падает в `body`.
    it('keeps the focus in the menu when the sheet turns into a panel', () => {
      refuseFocusWhileHidden();
      const media = installSheetMedia(true);
      renderMenu(makeAnchor());
      expect(screen.getByRole('menuitem', { name: 'Открыть задачу' })).toHaveClass(
        actionSheetClassNames.item,
      );
      expect(screen.getByRole('menuitem', { name: 'Открыть задачу' })).toHaveFocus();

      media.set(false);

      expect(panelOf()).not.toBeNull();
      expect(screen.getByRole('menuitem', { name: 'Открыть задачу' })).toHaveFocus();
    });

    // Клавиатура у «⋯» работает и в листе — иначе «⋯» на узком окне без мыши мёртв.
    it('keeps the anchor keyboard in the sheet', async () => {
      const user = userEvent.setup();
      renderMenu(makeAnchor(), { presentation: 'sheet' });

      expect(screen.getByRole('menuitem', { name: 'Открыть задачу' })).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('menuitem', { name: 'Взять себе' })).toHaveFocus();
    });
  });

  // Подсказка второй строкой — ось кита (решение владельца 15.09): погашенная доска
  // без колонок в подменю «Перенести на доску» объясняет причину и в панели, и в
  // листе, где `title` не показать.
  describe('подсказка пункта', () => {
    const HINT = 'В доске нет колонок — задачу принять некуда';
    const BOARD_ITEMS = (
      <>
        <MenuItem disabled>DEV · текущая</MenuItem>
        <MenuItem disabled hint={HINT}>
          ARC · Архив
        </MenuItem>
        <MenuItem>OPS · Операции</MenuItem>
      </>
    );

    it.each([
      {
        presentation: 'panel' as const,
        item: popupClassNames.item,
        text: popupClassNames.itemText,
        label: popupClassNames.itemLabel,
        hint: popupClassNames.itemHint,
      },
      {
        presentation: 'sheet' as const,
        item: actionSheetClassNames.item,
        text: actionSheetClassNames.itemText,
        label: actionSheetClassNames.itemLabel,
        hint: actionSheetClassNames.itemHint,
      },
    ])(
      'draws the hint of a disabled item as a second line and reads it in the $presentation',
      async ({ presentation, item: itemClass, text, label, hint: hintClass }) => {
        const user = userEvent.setup();
        renderMenu(makeAnchor(), { children: BOARD_ITEMS, presentation });

        const item = screen.getByRole('menuitem', { name: 'ARC · Архив' });
        const hint = screen.getByText(HINT);

        expect(item).toHaveClass(itemClass);
        expect(item).toHaveAttribute('aria-disabled', 'true');
        expect(hint).toHaveClass(hintClass);
        expect(hint.parentElement).toHaveClass(text);
        expect(hint.parentElement?.parentElement).toBe(item);
        expect(hint.closest(`.${label}`)).toBeNull();
        expect(item).toHaveAttribute('aria-describedby', hint.id);

        // Фокус открытия — на единственном доступном пункте; стрелка вверх встаёт
        // на погашенный, и скринридер читает причину.
        expect(screen.getByRole('menuitem', { name: 'OPS · Операции' })).toHaveFocus();
        await user.keyboard('{ArrowUp}');
        expect(item).toHaveFocus();
        expect(item).toHaveAccessibleDescription(HINT);

        // Пункт без подсказки — прежняя разметка.
        const plain = screen.getByRole('menuitem', { name: 'OPS · Операции' });
        expect([...plain.children].map((child) => child.className)).toEqual([label]);
        expect(plain).not.toHaveAttribute('aria-describedby');
      },
    );
  });

  describe('группы выбора (K-53)', () => {
    const SORT_ITEMS = (
      <>
        <MenuGroup label="Поле">
          <MenuItem checked={false}>Создана</MenuItem>
          <MenuItem checked>Название</MenuItem>
        </MenuGroup>
        <MenuGroup label="Порядок">
          <MenuItem checked>А → Я</MenuItem>
          <MenuItem checked={false}>Я → А</MenuItem>
        </MenuGroup>
      </>
    );

    it.each(['panel', 'sheet'] as const)(
      'names each group by its label and marks one radio item in the %s',
      (presentation) => {
        renderMenu(makeAnchor(), { children: SORT_ITEMS, presentation });

        const field = screen.getByRole('group', { name: 'Поле' });
        const order = screen.getByRole('group', { name: 'Порядок' });
        expect(
          within(field)
            .getAllByRole('menuitemradio')
            .map((item) => [item.textContent, item.getAttribute('aria-checked')]),
        ).toEqual([
          ['Создана', 'false'],
          ['Название', 'true'],
        ]);
        expect(within(order).getByRole('menuitemradio', { name: 'А → Я' })).toBeChecked();
        // Подпись — не пункт: стрелки и роль её не видят.
        expect(within(field).queryByRole('menuitem')).toBeNull();
        const label = within(field).getByText('Поле');
        expect(label).toHaveClass(menuClassNames.groupLabel);
        expect(label.classList.contains(menuClassNames.groupLabelSheet)).toBe(
          presentation === 'sheet',
        );
      },
    );

    it('draws the check only on the checked item, in a column every radio item keeps', () => {
      renderMenu(makeAnchor(), { children: SORT_ITEMS, presentation: 'panel' });

      const checked = screen.getByRole('menuitemradio', { name: 'Название' });
      const unchecked = screen.getByRole('menuitemradio', { name: 'Создана' });
      expect(checked.querySelector(`.${checkClassNames.slot} svg`)).not.toBeNull();
      expect(unchecked.querySelector(`.${checkClassNames.slot}`)).not.toBeNull();
      expect(unchecked.querySelector(`.${checkClassNames.slot} svg`)).toBeNull();
    });

    it('walks the arrows across both groups, skipping the labels', async () => {
      const user = userEvent.setup();
      renderMenu(makeAnchor(), { children: SORT_ITEMS, presentation: 'panel' });

      expect(screen.getByRole('menuitemradio', { name: 'Создана' })).toHaveFocus();
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(screen.getByRole('menuitemradio', { name: 'А → Я' })).toHaveFocus();
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(screen.getByRole('menuitemradio', { name: 'Создана' })).toHaveFocus();
    });

    it('chooses a radio item with a click and asks to close', async () => {
      const user = userEvent.setup();
      const onChoose = vi.fn();
      const { onClose } = renderMenu(makeAnchor(), {
        presentation: 'panel',
        children: (
          <MenuGroup label="Порядок">
            <MenuItem checked={false} onClick={onChoose}>
              Я → А
            </MenuItem>
          </MenuGroup>
        ),
      });

      await user.click(screen.getByRole('menuitemradio', { name: 'Я → А' }));

      expect(onChoose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith('select');
    });
  });

  // Фильтр «Приоритет» доски и «Задач» (K-53, MenuPanel `multi`): отмечают
  // несколько уровней — пункты-флажки.
  describe('флажки мультивыбора (K-53)', () => {
    const FILTER_ITEMS = (
      <>
        <MenuItem>Все</MenuItem>
        <MenuItem checkRole="checkbox" checked={false}>
          Без приоритета
        </MenuItem>
        <MenuItem checkRole="checkbox" checked>
          Наивысший
        </MenuItem>
        <MenuItem checkRole="checkbox" checked>
          Высокий
        </MenuItem>
      </>
    );

    it.each(['panel', 'sheet'] as const)(
      'reads the items as checkboxes with the check column in the %s',
      (presentation) => {
        renderMenu(makeAnchor(), { children: FILTER_ITEMS, presentation });

        expect(
          screen
            .getAllByRole('menuitemcheckbox')
            .map((item) => [item.textContent, item.getAttribute('aria-checked')]),
        ).toEqual([
          ['Без приоритета', 'false'],
          ['Наивысший', 'true'],
          ['Высокий', 'true'],
        ]);
        expect(screen.queryByRole('menuitemradio')).toBeNull();
        const high = screen.getByRole('menuitemcheckbox', { name: 'Высокий' });
        const none = screen.getByRole('menuitemcheckbox', { name: 'Без приоритета' });
        expect(high.querySelector(`.${checkClassNames.slot} svg`)).not.toBeNull();
        expect(none.querySelector(`.${checkClassNames.slot}`)).not.toBeNull();
        expect(none.querySelector(`.${checkClassNames.slot} svg`)).toBeNull();
      },
    );

    it('walks the arrows across plain items and checkboxes', async () => {
      const user = userEvent.setup();
      renderMenu(makeAnchor(), { children: FILTER_ITEMS, presentation: 'panel' });

      expect(screen.getByRole('menuitem', { name: 'Все' })).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('menuitemcheckbox', { name: 'Без приоритета' })).toHaveFocus();
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(screen.getByRole('menuitemcheckbox', { name: 'Высокий' })).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('menuitem', { name: 'Все' })).toHaveFocus();
      await user.keyboard('{ArrowUp}');
      expect(screen.getByRole('menuitemcheckbox', { name: 'Высокий' })).toHaveFocus();
    });

    it('toggles a checkbox with a click, Enter or Space and keeps the menu open', async () => {
      const user = userEvent.setup();
      const onToggle = vi.fn();
      const { onClose } = renderMenu(makeAnchor(), {
        presentation: 'panel',
        children: (
          <>
            <MenuItem checkRole="checkbox" checked={false} onClick={onToggle}>
              Низкий
            </MenuItem>
            <MenuItem>Сбросить</MenuItem>
          </>
        ),
      });
      const low = screen.getByRole('menuitemcheckbox', { name: 'Низкий' });

      await user.click(low);
      expect(low).toHaveFocus();
      await user.keyboard('{Enter}');
      await user.keyboard(' ');

      expect(onToggle).toHaveBeenCalledTimes(3);
      expect(onClose).not.toHaveBeenCalled();
      // Обычный пункт рядом закрывает, как прежде.
      await user.click(screen.getByRole('menuitem', { name: 'Сбросить' }));
      expect(onClose).toHaveBeenCalledWith('select');
    });
  });

  describe('useContextMenuPoint', () => {
    const pointerDown = (target: Element, pointerType: string): void => {
      const event = new Event('pointerdown', { bubbles: true });
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      target.dispatchEvent(event);
    };

    const Card = ({ onPoint }: { onPoint: (point: unknown) => void }) => {
      const contextPoint = useContextMenuPoint();
      return (
        // biome-ignore lint/a11y/noStaticElementInteractions: карточка витрины теста, правый клик — дубль «⋯»
        <div data-testid="card" onContextMenu={(event) => onPoint(contextPoint(event))}>
          Карточка
        </div>
      );
    };

    it('opens for a mouse at the cursor and cancels the browser menu', () => {
      const onPoint = vi.fn();
      render(<Card onPoint={onPoint} />);
      const card = screen.getByTestId('card');

      pointerDown(card, 'mouse');
      const notPrevented = fireEvent.contextMenu(card, { clientX: 40, clientY: 60 });

      expect(onPoint).toHaveBeenCalledWith({ x: 40, y: 60 });
      expect(notPrevented).toBe(false);
    });

    // Прототип :2211: перо — как мышь.
    it('opens for a pen', () => {
      const onPoint = vi.fn();
      render(<Card onPoint={onPoint} />);
      const card = screen.getByTestId('card');

      pointerDown(card, 'pen');
      fireEvent.contextMenu(card, { clientX: 40, clientY: 60 });

      expect(onPoint).toHaveBeenCalledWith({ x: 40, y: 60 });
    });

    // Прототип :2214: касание не открывает, а системная выноска остаётся.
    it('ignores a touch and leaves the browser menu alone', () => {
      const onPoint = vi.fn();
      render(<Card onPoint={onPoint} />);
      const card = screen.getByTestId('card');

      pointerDown(card, 'touch');
      const notPrevented = fireEvent.contextMenu(card, { clientX: 40, clientY: 60 });

      expect(onPoint).toHaveBeenCalledWith(null);
      expect(notPrevented).toBe(true);
    });

    it('ignores the context menu key', () => {
      const onPoint = vi.fn();
      render(<Card onPoint={onPoint} />);
      const card = screen.getByTestId('card');

      pointerDown(card, 'mouse');
      fireEvent.keyDown(card, { key: 'ContextMenu' });
      const notPrevented = fireEvent.contextMenu(card);

      expect(onPoint).toHaveBeenCalledWith(null);
      expect(notPrevented).toBe(true);
    });
  });
});

/**
 * Протяжка указателем. jsdom не знает `PointerEvent` — мышиное событие с
 * `pointerId`, как в тестах ядра. Палец постоял перед отпусканием: броска нет.
 */
const swipe = (target: Element, from: number, to: number): void => {
  let time = 1000;
  const now = vi.spyOn(performance, 'now').mockImplementation(() => time);
  const pointer = (type: string, clientY: number): void => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    act(() => {
      target.dispatchEvent(event);
    });
  };
  pointer('pointerdown', from);
  time += 10;
  pointer('pointermove', (from + to) / 2);
  time += 10;
  pointer('pointermove', to);
  time += 200;
  pointer('pointerup', to);
  now.mockRestore();
};

describe('Menu sheet detents and swipe (react)', () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  const renderSheet = (props: { expandLabel?: string; collapseLabel?: string } = {}) => {
    const onClose = vi.fn<(reason: MenuCloseReason) => void>();
    render(
      <Menu
        open
        anchor={makeAnchor()}
        label="Действия с задачей"
        title="DEV-14"
        presentation="sheet"
        onClose={onClose}
        {...props}
      >
        {TASK_ITEMS}
      </Menu>,
    );
    const surface = document.querySelector<HTMLElement>(`.${menuClassNames.sheet}`) as HTMLElement;
    return { onClose, surface };
  };

  // L3-24g: нажатие на ручку переключает положение; меню при этом не
  // закрывается — ручка не пункт.
  it('toggles the detent on a press on the handle without closing', async () => {
    const user = userEvent.setup();
    const { onClose, surface } = renderSheet({
      expandLabel: 'Развернуть',
      collapseLabel: 'Свернуть',
    });
    expect(surface).toHaveClass(sheetClassNames.surfaceCollapsed);

    await user.click(screen.getByRole('button', { name: 'Развернуть' }));

    expect(surface).toHaveClass(sheetClassNames.surfaceExpanded);
    expect(screen.getByRole('button', { name: 'Свернуть' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  // Имя списка — заголовок, пока он нарисован, иначе `label`; оба сразу не ставятся.
  it('names the list by the title, or by the label without one', () => {
    renderSheet();
    const titled = screen.getByRole('menu', { name: 'DEV-14' });
    expect(titled).not.toHaveAttribute('aria-label');
    cleanup();

    render(
      <Menu
        open
        anchor={makeAnchor()}
        label="Действия с задачей"
        presentation="sheet"
        onClose={() => undefined}
      >
        {TASK_ITEMS}
      </Menu>,
    );
    expect(screen.getByRole('menu', { name: 'Действия с задачей' })).not.toHaveAttribute(
      'aria-labelledby',
    );
  });

  // Стрелки ходят по пунктам, ручку не задевая.
  it('keeps the handle out of the arrow keys', async () => {
    const user = userEvent.setup();
    renderSheet();
    const items = screen.getAllByRole('menuitem');
    items.at(-1)?.focus();

    await user.keyboard('{ArrowDown}');

    expect(items[0]).toHaveFocus();
  });

  // L3-15: смахнутый вниз лист просит закрыться, как нажатие на затемнение.
  it('asks to close as outside once swiped down', () => {
    const { onClose } = renderSheet();

    swipe(screen.getByRole('button', { name: 'Expand' }), 100, 260);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('outside');
  });
});

// AMBT-402 (NF-27.8): чипы-тумблеры над списком листа, вне `role="menu"`.
describe('Menu sheetHeader (react)', () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
  });

  const Filters = ({
    presentation = 'sheet',
    onClose = () => undefined,
  }: {
    presentation?: 'sheet' | 'panel';
    onClose?: (reason: MenuCloseReason) => void;
  }) => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const [mine, setMine] = useState(false);
    const [submenu, setSubmenu] = useState(false);
    return (
      <>
        <button type="button" onClick={(event) => setAnchor(event.currentTarget)}>
          Фильтры
        </button>
        <Menu
          open={anchor !== null}
          anchor={anchor}
          label="Фильтры"
          title="Фильтры"
          presentation={presentation}
          onBack={submenu ? () => setSubmenu(false) : undefined}
          backLabel="Назад"
          sheetHeader={
            submenu ? undefined : (
              <MenuGroup label="Быстрые фильтры">
                <Button size="compact" active={mine} onClick={() => setMine(!mine)}>
                  Мои
                </Button>
                <Button size="compact" active={false}>
                  Обновлённые недавно
                </Button>
              </MenuGroup>
            )
          }
          onClose={(reason) => {
            onClose(reason);
            setAnchor(null);
          }}
        >
          {submenu ? (
            <MenuItem>Все</MenuItem>
          ) : (
            <>
              <MenuItem submenu onClick={() => setSubmenu(true)}>
                Исполнитель
              </MenuItem>
              <MenuItem>Заблокированные</MenuItem>
            </>
          )}
        </Menu>
      </>
    );
  };

  const open = async (props: Parameters<typeof Filters>[0] = {}) => {
    const user = userEvent.setup();
    render(<Filters {...props} />);
    await user.click(screen.getByRole('button', { name: 'Фильтры' }));
    return user;
  };

  it('draws between the title and the list, outside the menu role', async () => {
    await open();

    const header = document.querySelector<HTMLElement>(`.${menuClassNames.sheetHeader}`);
    const menu = screen.getByRole('menu', { name: 'Фильтры' });
    expect(header?.previousElementSibling).toHaveClass(actionSheetClassNames.title);
    expect(header?.nextElementSibling).toBe(menu);
    const group = screen.getByRole('group', { name: 'Быстрые фильтры' });
    expect(menu).not.toContainElement(group);
    expect(group.firstElementChild).toHaveClass(menuClassNames.groupLabelSheet);
  });

  it('draws nothing without the slot and nothing in the panel', async () => {
    render(
      <Menu open anchor={makeAnchor()} label="Меню" presentation="sheet" onClose={() => undefined}>
        <MenuItem>Открыть</MenuItem>
      </Menu>,
    );
    expect(document.querySelector(`.${menuClassNames.sheetHeader}`)).toBeNull();
    cleanup();

    await open({ presentation: 'panel' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Быстрые фильтры' })).toBeNull();
  });

  it('focuses the first item, walks between the chips and the list with Tab', async () => {
    const onClose = vi.fn();
    const user = await open({ onClose });
    const first = screen.getByRole('menuitem', { name: 'Исполнитель' });
    expect(first).toHaveFocus();

    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Обновлённые недавно' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Мои' })).toHaveFocus();
    await user.tab();
    await user.tab();
    expect(first).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('toggles a chip with a click, Enter or Space and keeps the menu and the focus', async () => {
    const onClose = vi.fn();
    const user = await open({ onClose });
    const mine = screen.getByRole('button', { name: 'Мои' });

    await user.click(mine);
    expect(mine).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{Enter}');
    expect(mine).toHaveAttribute('aria-pressed', 'false');
    await user.keyboard(' ');
    expect(mine).toHaveAttribute('aria-pressed', 'true');
    expect(mine).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the arrows on the items and enters the list from a chip', async () => {
    const user = await open();
    const items = screen.getAllByRole('menuitem');

    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(items[0]).toHaveFocus();

    screen.getByRole('button', { name: 'Мои' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(items[0]).toHaveFocus();
  });

  it('closes on Escape from a chip and returns the focus to the anchor', async () => {
    const onClose = vi.fn();
    const user = await open({ onClose });
    screen.getByRole('button', { name: 'Мои' }).focus();

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledExactlyOnceWith('escape');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('button', { name: 'Фильтры' })).toHaveFocus();
  });

  it('leaves with the consumer in a submenu, the focus stays in the list', async () => {
    const user = await open();

    await user.click(screen.getByRole('menuitem', { name: 'Исполнитель' }));

    expect(document.querySelector(`.${menuClassNames.sheetHeader}`)).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Все' })).toHaveFocus();
  });
});
