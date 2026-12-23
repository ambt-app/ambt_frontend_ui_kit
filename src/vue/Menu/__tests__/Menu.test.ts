import userEvent from '@testing-library/user-event';
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, type PropType, ref, type VNodeChild } from 'vue';
import {
  actionSheetClassNames,
  checkClassNames,
  MENU_SHEET_MEDIA_QUERY,
  type MenuAnchor,
  type MenuPoint,
  menuClassNames,
  popoverClassNames,
  popupClassNames,
  sheetClassNames,
} from '../../../core';
import Button from '../../Button/Button.vue';
import Drawer from '../../Drawer/Drawer.vue';
import Separator from '../../Separator/Separator.vue';
import Menu from '../Menu.vue';
import MenuGroup from '../MenuGroup.vue';
import MenuItem from '../MenuItem.vue';
import { useContextMenuPoint } from '../useContextMenuPoint';

// Шторка переносит слой в `body` (`Teleport`, AMBT-327): её содержимое не в
// поддереве `wrapper`, искать его — по документу.
const drawerPage = () => new DOMWrapper(document.body);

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
const installSheetMedia = (initial: boolean): { set: (matches: boolean) => Promise<void> } => {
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
    set: async (matches) => {
      current = matches;
      for (const listener of listeners) {
        listener();
      }
      await flushPromises();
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
      for (const callback of observed.values()) {
        callback([], {} as ResizeObserver);
      }
    },
  };
};

const panelOf = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`.${menuClassNames.panel}`);

const itemNamed = (name: string): HTMLElement =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
    (node) => (node.getAttribute('aria-label') ?? node.textContent?.trim()) === name,
  ) as HTMLElement;

const taskItems = (): VNodeChild[] => [
  h(MenuItem, null, () => 'Открыть задачу'),
  h(MenuItem, null, () => 'Взять себе'),
  h(MenuItem, { submenu: true }, () => 'Перенести в колонку'),
  h(MenuItem, null, () => 'Копировать ссылку'),
  h(Separator),
  h(MenuItem, { disabled: true }, () => 'В архив'),
];

const mountMenu = async (
  anchor: MenuAnchor | null,
  {
    items = taskItems,
    presentation,
    open = true,
  }: {
    items?: () => VNodeChild[];
    presentation?: 'panel' | 'sheet';
    open?: boolean;
  } = {},
) => {
  const wrapper = mount(Menu, {
    props: {
      open,
      anchor,
      label: 'Действия с задачей',
      title: 'DEV-14 · Починить импорт',
      presentation,
    },
    slots: { default: items },
    attachTo: document.body,
  });
  await flushPromises();
  return wrapper;
};

/**
 * Меню задачи, как в трекере: подменю колонок подменяет список, «‹» возвращает,
 * выбор закрывает.
 */
const TaskMenu = defineComponent({
  props: {
    anchor: { type: Object as PropType<MenuAnchor>, required: true },
    onClose: { type: Function as PropType<(reason: string) => void>, default: () => {} },
    presentation: { type: String as PropType<'panel' | 'sheet'>, default: undefined },
  },
  setup(props) {
    const sub = ref(false);
    return () =>
      h(
        Menu,
        {
          open: true,
          anchor: props.anchor,
          presentation: props.presentation,
          label: 'Действия с задачей',
          title: sub.value ? 'Перенести в колонку' : 'DEV-14 · Починить импорт',
          onBack: sub.value
            ? () => {
                sub.value = false;
              }
            : undefined,
          backLabel: 'Назад',
          note: sub.value ? 'Ключ не меняется' : undefined,
          onClose: props.onClose,
        },
        {
          default: () =>
            sub.value
              ? [
                  h(MenuItem, { key: 'todo', disabled: true }, () => 'Бэклог · текущая'),
                  h(MenuItem, { key: 'doing' }, () => 'В работе'),
                  h(MenuItem, { key: 'done' }, () => 'Готово'),
                  h(MenuItem, { key: 'review' }, () => 'Ревью'),
                  h(MenuItem, { key: 'blocked' }, () => 'Заблокировано'),
                  h(MenuItem, { key: 'later' }, () => 'Потом'),
                ]
              : [
                  h(MenuItem, { key: 'open' }, () => 'Открыть задачу'),
                  h(
                    MenuItem,
                    {
                      key: 'move',
                      submenu: true,
                      onClick: () => {
                        sub.value = true;
                      },
                    },
                    () => 'Перенести в колонку',
                  ),
                ],
        },
      );
  },
});

const setViewport = (width: number, height: number): void => {
  vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(width);
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(height);
};

const keydown = (key: string, target: EventTarget = document.body): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};

// Открытое меню держит слушатели на документе; не сними их — и Esc следующего
// теста первым взяло бы меню предыдущего.
enableAutoUnmount(afterEach);

describe('Menu (vue)', () => {
  beforeEach(() => {
    installPanelHeight();
    setViewport(1280, 800);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollHeight');
  });

  it('renders a labelled menu with a header into the body', async () => {
    await mountMenu(makeAnchor());

    const menu = panelOf() as HTMLElement;
    expect(menu.getAttribute('role')).toBe('menu');
    // С заголовком меню называется им (как `ActionSheet`), `label` — без него.
    expect(menu).toHaveAccessibleName('DEV-14 · Починить импорт');
    expect(menu.parentElement).toBe(document.body);
    expect(menu.classList.contains(popoverClassNames.panel)).toBe(true);
    expect(menu.classList.contains(menuClassNames.panelToolbar)).toBe(false);
    expect(menu.querySelector(`.${menuClassNames.title}`)?.textContent).toBe(
      'DEV-14 · Починить импорт',
    );
    expect(itemNamed('Открыть задачу').classList.contains(popupClassNames.item)).toBe(true);
  });

  it('renders nothing while closed or without an anchor', async () => {
    await mountMenu(makeAnchor(), { open: false });
    expect(panelOf()).toBeNull();

    await mountMenu(null);
    expect(panelOf()).toBeNull();
  });

  describe('позиция', () => {
    // Прототип :2207–2208: правый край по «⋯», на 4 ниже.
    it('stands under the anchor with the right edges aligned', async () => {
      await mountMenu(makeAnchor(100, 422));
      const panel = panelOf() as HTMLElement;

      expect(panel.style.left).toBe(`${422 - 236}px`);
      expect(panel.style.top).toBe(`${122 + 4}px`);
      expect(panel.style.width).toBe('236px');
    });

    // Стиль — от верхнего края, как `top:{{ cmT }}` прототипа (:801).
    it('flips above the anchor near the bottom edge', async () => {
      await mountMenu(makeAnchor(700, 422));
      const panel = panelOf() as HTMLElement;

      expect(panel.style.top).toBe(`${700 - 4 - heightOf(5)}px`);
      expect(panel.style.bottom).toBe('');
    });

    // Прототип :2216–2217: у правого края прижим к 8, у нижнего — низ на курсоре.
    it('stands at the point, pressed to the right and bottom edges', async () => {
      await mountMenu({ x: 1250, y: 760 });
      const panel = panelOf() as HTMLElement;

      expect(panel.style.left).toBe(`${1280 - 236 - 8}px`);
      expect(panel.style.top).toBe(`${760 - heightOf(5)}px`);
    });

    it('stands at the point with its top-left corner', async () => {
      await mountMenu({ x: 300, y: 200 });
      const panel = panelOf() as HTMLElement;

      expect(panel.style.left).toBe('300px');
      expect(panel.style.top).toBe('200px');
    });

    // 5 пунктов от 600 влезают (600 + 182 ≤ 792), 6 — уже нет (600 + 216).
    // Сторона остаётся (прототип :2368–2369): сдвиг вверх на выход за отступ.
    it('re-measures after the content changed', async () => {
      const count = ref(5);
      const Host = defineComponent({
        setup: () => () =>
          h(
            Menu,
            { open: true, anchor: { x: 300, y: 600 }, label: 'Меню', onClose: () => {} },
            {
              default: () =>
                Array.from({ length: count.value }, (_, index) =>
                  h(MenuItem, { key: index }, () => `Пункт ${index}`),
                ),
            },
          ),
      });
      mount(Host, { attachTo: document.body });
      await flushPromises();
      expect(panelOf()?.style.top).toBe('600px');

      count.value = 6;
      await flushPromises();

      expect(panelOf()?.style.top).toBe(`${792 - heightOf(6)}px`);
    });

    // Ревью «прототип», 1: меню, раскрытое над курсором, от подменю покороче не
    // перепрыгивает под курсор — шапка с «‹» остаётся на месте.
    it('keeps the side and the header in place when the submenu is shorter', async () => {
      const count = ref(7);
      const Host = defineComponent({
        setup: () => () =>
          h(
            Menu,
            { open: true, anchor: { x: 300, y: 600 }, label: 'Меню', onClose: () => {} },
            {
              default: () =>
                Array.from({ length: count.value }, (_, index) =>
                  h(MenuItem, { key: `${count.value}-${index}` }, () => `Пункт ${index}`),
                ),
            },
          ),
      });
      mount(Host, { attachTo: document.body });
      await flushPromises();
      // 600 + 250 > 792 — над курсором: 350–600.
      expect(panelOf()?.style.top).toBe(`${600 - heightOf(7)}px`);

      count.value = 4;
      await flushPromises();
      // 600 + 148 влезло бы вниз, но верх держится.
      expect(panelOf()?.style.top).toBe(`${600 - heightOf(7)}px`);

      count.value = 7;
      await flushPromises();
      expect(panelOf()?.style.top).toBe(`${600 - heightOf(7)}px`);
    });

    // Ревью «поведение», 4: дочерний компонент сам дозагрузил пункты — меню не
    // обновлялось (`onUpdated` на потомка не срабатывает), но панель
    // перемеряется по своему размеру.
    it('re-measures when a child grew the panel without updating the menu', async () => {
      const observer = installResizeObserver();
      const boards = { grow: () => {} };
      const Boards = defineComponent({
        setup() {
          const count = ref(2);
          boards.grow = () => {
            count.value = 12;
          };
          return () =>
            Array.from({ length: count.value }, (_, index) =>
              h(MenuItem, { key: index }, () => `Доска ${index}`),
            );
        },
      });
      await mountMenu(makeAnchor(578, 422), { items: () => [h(Boards)] });
      // Два пункта: 604 + 80 влезают — вниз.
      expect(panelOf()?.style.top).toBe('604px');

      boards.grow();
      await flushPromises();
      observer.notify();
      await flushPromises();

      // 12 пунктов: 420px от 604 до отступа не достают — сдвиг вверх, сторона та же.
      expect(panelOf()?.style.top).toBe(`${792 - heightOf(12)}px`);
    });

    it('re-plans on window resize instead of closing', async () => {
      const wrapper = await mountMenu({ x: 1000, y: 200 });
      expect(panelOf()?.style.left).toBe('1000px');

      setViewport(1100, 800);
      window.dispatchEvent(new Event('resize'));
      await flushPromises();

      expect(panelOf()?.style.left).toBe(`${1100 - 236 - 8}px`);
      expect(wrapper.emitted('close')).toBeUndefined();
    });

    // Ревью «поведение», 1: якорь сняли с документа (перемонтирование карточки),
    // а меню открыто — панель остаётся у него, а не уходит в угол (8, 4).
    it('keeps its place when the anchor left the document', async () => {
      const anchor = makeDetachableAnchor(100, 422);
      const wrapper = await mountMenu(anchor);
      expect(panelOf()?.style.left).toBe(`${422 - 236}px`);

      anchor.remove();
      await wrapper.setProps({ title: 'DEV-14 · Починить импорт, перемонтирована' });
      await flushPromises();

      expect(panelOf()?.style.left).toBe(`${422 - 236}px`);
      expect(panelOf()?.style.top).toBe(`${122 + 4}px`);
    });

    // Лист на узком окне, окно расширили: трекер сменил дерево, старой «⋯» в
    // документе нет, а меню стало панелью — у того места, где «⋯» была.
    it('becomes a panel at the old anchor after the page swapped its tree at 768', async () => {
      const media = installSheetMedia(true);
      const anchor = makeDetachableAnchor(100, 422);
      await mountMenu(anchor);
      expect(panelOf()).toBeNull();

      anchor.remove();
      await media.set(false);

      expect(panelOf()?.style.left).toBe(`${422 - 236}px`);
      expect(panelOf()?.style.top).toBe(`${122 + 4}px`);
    });

    it('stays inside the dialog that holds the anchor', async () => {
      const dialog = document.createElement('dialog');
      document.body.append(dialog);
      const anchor = makeAnchor();
      dialog.append(anchor);

      await mountMenu(anchor);

      expect(panelOf()?.parentElement).toBe(dialog);
    });

    // Перехватчика нет: в верхний слой поднимается сама панель.
    it('raises the panel itself into the top layer', async () => {
      const showPopover = vi.fn();
      Object.defineProperty(HTMLElement.prototype, 'showPopover', {
        configurable: true,
        value: showPopover,
      });
      try {
        await mountMenu(makeAnchor());

        expect(panelOf()?.getAttribute('popover')).toBe('manual');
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
      const wrapper = await mountMenu(makeAnchor());

      expect(document.querySelector(`.${popoverClassNames.layer}`)).toBeNull();
      await user.click(card);

      expect(wrapper.emitted('close')).toEqual([['outside']]);
      expect(neighbour).toHaveBeenCalledTimes(1);
    });

    it('lets a right click through to the neighbour card', async () => {
      const card = document.createElement('div');
      const onContextMenu = vi.fn();
      card.addEventListener('contextmenu', onContextMenu);
      document.body.append(card);
      const wrapper = await mountMenu({ x: 300, y: 200 });

      const press = new MouseEvent('mousedown', { button: 2, bubbles: true, cancelable: true });
      card.dispatchEvent(press);
      const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      card.dispatchEvent(menu);

      expect(wrapper.emitted('close')).toEqual([['outside']]);
      expect(press.defaultPrevented).toBe(false);
      expect(menu.defaultPrevented).toBe(false);
      expect(onContextMenu).toHaveBeenCalledTimes(1);
    });

    it('keeps the menu open on a press on its own anchor', async () => {
      const anchor = makeAnchor();
      const wrapper = await mountMenu(anchor);

      anchor.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      itemNamed('Открыть задачу').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));

      expect(wrapper.emitted('close')).toBeUndefined();
    });

    it('closes on Escape and marks the key handled', async () => {
      const wrapper = await mountMenu({ x: 300, y: 200 });

      const event = keydown('Escape');

      expect(wrapper.emitted('close')).toEqual([['escape']]);
      expect(event.defaultPrevented).toBe(true);
    });

    // Ревью «поведение», 5: меню доски открыто, с клавиатуры открыли меню задачи
    // — Esc закрывает последнее и отдаёт фокус его «⋯», следующий Esc — первое.
    it('gives Escape to the menu opened last', async () => {
      const board = makeAnchor(40, 1200);
      const task = makeAnchor(300, 422);
      const closed: string[] = [];
      const taskOpen = ref(false);
      const Host = defineComponent({
        setup: () => () => [
          h(
            Menu,
            {
              open: true,
              anchor: board,
              label: 'Действия с доской',
              onClose: (reason: string) => closed.push(`board:${reason}`),
            },
            { default: () => h(MenuItem, null, () => 'Переименовать доску') },
          ),
          h(
            Menu,
            {
              open: taskOpen.value,
              anchor: task,
              label: 'Действия с задачей',
              onClose: (reason: string) => {
                closed.push(`task:${reason}`);
                taskOpen.value = false;
              },
            },
            { default: () => h(MenuItem, null, () => 'Открыть задачу') },
          ),
        ],
      });
      mount(Host, { attachTo: document.body });
      await flushPromises();
      taskOpen.value = true;
      await flushPromises();

      keydown('Escape');
      await flushPromises();
      expect(closed).toStrictEqual(['task:escape']);
      expect(document.activeElement).toBe(task);

      keydown('Escape');
      expect(closed).toStrictEqual(['task:escape', 'board:escape']);
      expect(document.activeElement).toBe(board);
    });

    it('takes the first Escape inside a Drawer', async () => {
      const user = userEvent.setup();
      const onDrawerClose = vi.fn();
      const InDrawer = defineComponent({
        setup() {
          const anchor = ref<HTMLElement | null>(null);
          return () =>
            h(
              Drawer,
              { open: true, title: 'Задача', closeLabel: 'Закрыть', onClose: onDrawerClose },
              {
                default: () => [
                  h(
                    'button',
                    {
                      type: 'button',
                      onClick: (event: MouseEvent) => {
                        anchor.value = event.currentTarget as HTMLElement;
                      },
                    },
                    '⋯',
                  ),
                  h(
                    Menu,
                    {
                      open: anchor.value !== null,
                      anchor: anchor.value,
                      label: 'Действия',
                      onClose: () => {
                        anchor.value = null;
                      },
                    },
                    { default: () => h(MenuItem, null, () => 'Открыть') },
                  ),
                ],
              },
            );
        },
      });
      mount(InDrawer, { attachTo: document.body });
      await flushPromises();
      const dots = drawerPage()
        .findAll('button')
        .find((button) => button.text() === '⋯');
      await dots?.trigger('click');
      await flushPromises();
      expect(panelOf()).not.toBeNull();

      await user.keyboard('{Escape}');
      await flushPromises();
      expect(panelOf()).toBeNull();
      expect(onDrawerClose).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      expect(onDrawerClose).toHaveBeenCalledTimes(1);
    });

    it('closes on a page scroll but not on a scroll inside the panel', async () => {
      const wrapper = await mountMenu(makeAnchor());

      panelOf()?.dispatchEvent(new Event('scroll'));
      expect(wrapper.emitted('close')).toBeUndefined();

      document.dispatchEvent(new Event('scroll'));
      expect(wrapper.emitted('close')).toEqual([['scroll']]);
    });

    it('closes on an item after its own handler', async () => {
      const user = userEvent.setup();
      const calls: string[] = [];
      const wrapper = mount(Menu, {
        props: {
          open: true,
          anchor: makeAnchor(),
          label: 'Меню',
          onClose: (reason: string) => calls.push(`close:${reason}`),
        },
        slots: {
          default: () =>
            h(MenuItem, { onClick: () => calls.push('item') }, () => 'Копировать ссылку'),
        },
        attachTo: document.body,
      });
      await flushPromises();

      await user.click(itemNamed('Копировать ссылку'));

      expect(calls).toStrictEqual(['item', 'close:select']);
      wrapper.unmount();
    });

    it('does not close on a submenu item, a disabled item or the back button', async () => {
      const user = userEvent.setup();
      const onBack = vi.fn();
      const onArchive = vi.fn();
      const wrapper = mount(Menu, {
        props: { open: true, anchor: { x: 10, y: 10 }, label: 'Меню', onBack },
        slots: {
          default: () => [
            h(MenuItem, { submenu: true }, () => 'Перенести в колонку'),
            h(MenuItem, { disabled: true, onClick: onArchive }, () => 'В архив'),
          ],
        },
        attachTo: document.body,
      });
      await flushPromises();

      await user.click(itemNamed('Перенести в колонку'));
      await user.click(itemNamed('В архив'));
      await user.click(itemNamed('Back'));

      expect(onBack).toHaveBeenCalledTimes(1);
      // Погашенный пункт щелчок получает (`aria-disabled`, а не `disabled`), но
      // обработчик не зовётся.
      expect(onArchive).not.toHaveBeenCalled();
      expect(wrapper.emitted('close')).toBeUndefined();
    });

    it('suppresses the browser context menu inside the panel', async () => {
      await mountMenu({ x: 300, y: 200 });
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });

      itemNamed('Взять себе').dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });
  });

  describe('клавиатура', () => {
    it('focuses the first enabled item when opened at an anchor', async () => {
      await mountMenu(makeAnchor());

      expect(document.activeElement).toBe(itemNamed('Открыть задачу'));
    });

    // Погашенный «В архив» в обходе (решение владельца 14.09, WAI-ARIA APG).
    // Прежде тест закреплял обратное — ↑ с первого пункта вёл на «Копировать
    // ссылку», мимо «В архив»: так пропускало погашенные меню трекера
    // (Menu.tsx:158), и перенос это повторял.
    it('cycles the arrows through every item at an anchor, a disabled one included', async () => {
      const user = userEvent.setup();
      await mountMenu(makeAnchor());

      await user.keyboard('{ArrowUp}');
      expect(document.activeElement).toBe(itemNamed('В архив'));

      await user.keyboard('{ArrowUp}');
      expect(document.activeElement).toBe(itemNamed('Копировать ссылку'));

      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(document.activeElement).toBe(itemNamed('Открыть задачу'));

      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(document.activeElement).toBe(itemNamed('Перенести в колонку'));
    });

    // Скринридер читает погашенный пункт «недоступно» (`aria-disabled`), фокус на
    // нём стоит, а Enter, пробел и щелчок его не выбирают и меню не закрывают.
    it.each(['panel', 'sheet'] as const)(
      'lands on a disabled item in the %s and never chooses it',
      async (presentation) => {
        const user = userEvent.setup();
        const onArchive = vi.fn();
        const wrapper = await mountMenu(makeAnchor(), {
          presentation,
          items: () => [
            h(MenuItem, null, () => 'Открыть задачу'),
            h(MenuItem, { disabled: true, onClick: onArchive }, () => 'В архив'),
          ],
        });

        await user.keyboard('{ArrowDown}');
        const archive = itemNamed('В архив') as HTMLButtonElement;
        expect(document.activeElement).toBe(archive);
        expect(archive.getAttribute('role')).toBe('menuitem');
        expect(archive.getAttribute('aria-disabled')).toBe('true');
        // Нативного `disabled` нет — иначе фокус на пункт не встал бы.
        expect(archive.disabled).toBe(false);

        await user.keyboard('{Enter}');
        await user.keyboard(' ');
        await user.click(archive);
        await flushPromises();

        expect(onArchive).not.toHaveBeenCalled();
        expect(wrapper.emitted('close')).toBeUndefined();
        expect(archive.isConnected).toBe(true);
        expect(document.activeElement).toBe(archive);
      },
    );

    it('returns the focus to the anchor on Escape', async () => {
      const user = userEvent.setup();
      const anchor = makeAnchor();
      await mountMenu(anchor);

      await user.keyboard('{Escape}');

      expect(document.activeElement).toBe(anchor);
    });

    // Ревью «доступность», 2: Enter на пункте закрывает меню, и фокус
    // возвращается на «⋯», а не падает в `body` (как у `Popover` кита).
    const mountClosable = async (anchor: HTMLElement, onClick?: () => void) => {
      const open = ref(true);
      const Host = defineComponent({
        setup: () => () =>
          h(
            Menu,
            {
              open: open.value,
              anchor,
              label: 'Действия с доской',
              onClose: () => {
                open.value = false;
              },
            },
            { default: () => h(MenuItem, { onClick }, () => 'Переименовать доску') },
          ),
      });
      mount(Host, { attachTo: document.body });
      await flushPromises();
    };

    it('returns the focus to the anchor after an item was chosen', async () => {
      const user = userEvent.setup();
      const anchor = makeAnchor();
      await mountClosable(anchor);
      expect(document.activeElement).toBe(itemNamed('Переименовать доску'));

      await user.keyboard('{Enter}');
      await flushPromises();

      expect(panelOf()).toBeNull();
      expect(document.activeElement).toBe(anchor);
    });

    // Фокус, который увёл сам пункт (поле модалки переименования), не отнимается.
    it('leaves the focus where the chosen item moved it', async () => {
      const user = userEvent.setup();
      const field = document.createElement('input');
      document.body.append(field);
      await mountClosable(makeAnchor(), () => field.focus());

      await user.keyboard('{Enter}');
      await flushPromises();

      expect(panelOf()).toBeNull();
      expect(document.activeElement).toBe(field);
    });

    // Снятому с документа якорю фокус не отдать: Esc только закрывает.
    it('does not focus an anchor that left the document on Escape', async () => {
      const anchor = makeDetachableAnchor();
      const wrapper = await mountMenu(anchor);
      anchor.remove();
      const focus = vi.spyOn(anchor, 'focus');

      keydown('Escape');

      expect(wrapper.emitted('close')).toEqual([['escape']]);
      expect(focus).not.toHaveBeenCalled();
    });

    // Решение владельца 14.09: у меню в точке клавиатуры нет.
    it('neither moves the focus nor takes the arrows at a point', async () => {
      const field = document.createElement('input');
      document.body.append(field);
      field.focus();
      await mountMenu({ x: 300, y: 200 });

      expect(document.activeElement).toBe(field);
      keydown('ArrowDown', field);
      expect(document.activeElement).toBe(field);

      field.blur();
      const event = keydown('ArrowDown');
      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(document.body);
    });

    it('moves the focus into the submenu that replaced the items', async () => {
      const user = userEvent.setup();
      mount(TaskMenu, { props: { anchor: makeAnchor() }, attachTo: document.body });
      await flushPromises();

      await user.keyboard('{ArrowDown}{Enter}');
      await flushPromises();

      expect(document.activeElement).toBe(itemNamed('В работе'));
      // Через погашенную текущую колонку к «‹»: прежде тест закреплял переход
      // прямо на «‹» — погашенные пункты тогда из обхода выпадали.
      await user.keyboard('{ArrowUp}');
      expect(document.activeElement).toBe(itemNamed('Бэклог · текущая'));
      await user.keyboard('{ArrowUp}');
      expect(document.activeElement).toBe(itemNamed('Назад'));
    });
  });

  describe('подменю на месте', () => {
    it('swaps the content with a back button, a note and a new height', async () => {
      const user = userEvent.setup();
      mount(TaskMenu, { props: { anchor: { x: 300, y: 600 } }, attachTo: document.body });
      await flushPromises();
      expect(panelOf()?.style.top).toBe('600px');

      await user.click(itemNamed('Перенести в колонку'));
      await flushPromises();

      const panel = panelOf() as HTMLElement;
      expect(panel.querySelector(`.${menuClassNames.title}`)?.textContent?.trim()).toBe(
        'Перенести в колонку',
      );
      const note = panel.querySelector(`.${menuClassNames.note}`) as HTMLElement;
      expect(note.textContent?.trim()).toBe('Ключ не меняется');
      expect(panel.getAttribute('aria-describedby')).toBe(note.id);
      // Шесть колонок и «‹»: 7 × 34 + 12 = 250, от 600 до отступа не достаёт —
      // сдвиг вверх на выход за край, сторона та же.
      expect(panel.style.top).toBe(`${792 - 250}px`);

      await user.click(itemNamed('Назад'));
      await flushPromises();
      expect(itemNamed('Открыть задачу')).toBeDefined();
      expect(panelOf()?.style.top).toBe('600px');
    });

    // Ревью «доступность», 1: имя меню — заголовок. В подменю оно меняется, в
    // панели так же, как в листе, а пояснение описывает меню.
    it.each(['panel', 'sheet'] as const)(
      'renames the %s after the submenu swapped the content',
      async (presentation) => {
        const user = userEvent.setup();
        mount(TaskMenu, {
          props: { anchor: makeAnchor(), presentation },
          attachTo: document.body,
        });
        await flushPromises();
        const menu = (): HTMLElement => document.querySelector('[role="menu"]') as HTMLElement;
        expect(menu()).toHaveAccessibleName('DEV-14 · Починить импорт');

        await user.click(itemNamed('Перенести в колонку'));
        await flushPromises();

        expect(menu()).toHaveAccessibleName('Перенести в колонку');
        expect(menu()).toHaveAccessibleDescription('Ключ не меняется');
      },
    );

    it('names an untitled menu by its label', async () => {
      mount(Menu, {
        props: { open: true, anchor: { x: 10, y: 10 }, label: 'Фильтр по исполнителю' },
        slots: { default: () => h(MenuItem, null, () => 'Все') },
        attachTo: document.body,
      });
      await flushPromises();

      expect(document.querySelector('[role="menu"]')).toHaveAccessibleName('Фильтр по исполнителю');
    });

    it('marks a submenu item for assistive tech and draws the chevron', async () => {
      await mountMenu(makeAnchor());
      const item = itemNamed('Перенести в колонку');

      expect(item.getAttribute('aria-haspopup')).toBe('menu');
      expect(item.getAttribute('aria-expanded')).toBe('false');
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
    const mountBoardMore = async (
      anchor: MenuAnchor,
      { presentation, onBack }: { presentation?: 'panel' | 'sheet'; onBack?: () => void } = {},
    ) => {
      const wrapper = mount(Menu, {
        props: {
          open: true,
          anchor,
          variant: 'toolbar',
          label: 'Действия с доской',
          title: 'Доска «Разработка»',
          presentation,
          onBack,
          backLabel: 'Назад',
        },
        slots: {
          default: () => [
            h(MenuItem, null, () => 'Переименовать доску'),
            h(MenuItem, null, () => 'Участники продукта'),
            h(MenuItem, null, () => 'Колонки доски'),
            h(MenuItem, null, () => 'Копировать ссылку'),
            h(MenuItem, { tone: 'danger' }, () => 'Архивировать доску'),
          ],
        },
        attachTo: document.body,
      });
      await flushPromises();
      return wrapper;
    };

    // :450 — `min-width:210px` без `box-sizing`, `top:calc(100% + 6px)`, `right:0`;
    // поверхность --surface без появления — модификатор (styles.test.ts). jsdom
    // стилей кита не грузит, поэтому поле 6 и рамка 1px панели (styles.scss
    // Popover и Menu) поставлены здесь: 210 содержимого + 12 + 2 = 224 снаружи.
    it('stands under the button at 210px of content with the toolbar surface', async () => {
      const surface = document.createElement('style');
      surface.textContent = `.${popoverClassNames.panel}.${menuClassNames.panel} { padding: 6px; border: 1px solid; }`;
      document.body.append(surface);
      await mountBoardMore(makeMoreButton());
      const panel = panelOf() as HTMLElement;

      expect(panel.classList.contains(popoverClassNames.panel)).toBe(true);
      expect(panel.classList.contains(menuClassNames.panel)).toBe(true);
      expect(panel.classList.contains(menuClassNames.panelToolbar)).toBe(true);
      expect(panel.style.width).toBe('224px');
      expect(panel.style.left).toBe(`${1256 - 224}px`);
      expect(panel.style.top).toBe(`${96 + 6}px`);
    });

    // CH-10.5.3: «⋯» шапки списка чата — 260 снаружи при любых полях и рамке; оформление
    // то же, что у toolbar.
    it('stands under the button at 260px outside with variant toolbar-wide', async () => {
      const surface = document.createElement('style');
      surface.textContent = `.${popoverClassNames.panel}.${menuClassNames.panel} { padding: 6px; border: 1px solid; }`;
      document.body.append(surface);
      mount(Menu, {
        props: {
          open: true,
          anchor: makeMoreButton(),
          variant: 'toolbar-wide',
          label: 'Действия со списком',
        },
        slots: {
          default: () => h(MenuItem, { keyLabel: '⇧Esc' }, () => 'Отметить всё прочитанным'),
        },
        attachTo: document.body,
      });
      await flushPromises();
      const panel = panelOf() as HTMLElement;

      expect(panel.classList.contains(menuClassNames.panelToolbar)).toBe(true);
      expect(panel.style.width).toBe('260px');
      expect(panel.style.left).toBe(`${1256 - 260}px`);
      expect(panel.style.top).toBe(`${96 + 6}px`);
    });

    // AMBT-686: align: 'start' — левый край панели по левому краю якоря (кадр CH-10.5.3).
    it('puts the left edge on the anchor with align start and keeps the right one by default', async () => {
      const header = document.createElement('div');
      header.getBoundingClientRect = () =>
        ({ top: 60, bottom: 96, left: 212, right: 600, width: 388, height: 36 }) as DOMRect;
      document.body.append(header);
      const slots = { default: () => h(MenuItem, () => 'Один') };
      const first = mount(Menu, {
        props: { open: true, anchor: header, variant: 'toolbar-wide', align: 'start', label: 'A' },
        slots,
        attachTo: document.body,
      });
      await flushPromises();

      expect((panelOf() as HTMLElement).style.left).toBe('212px');
      first.unmount();

      mount(Menu, {
        props: { open: true, anchor: header, variant: 'toolbar-wide', label: 'A' },
        slots,
        attachTo: document.body,
      });
      await flushPromises();
      expect((panelOf() as HTMLElement).style.left).toBe(`${600 - 260}px`);
    });

    // AMBT-686: alignTo — позиция по краям блока, а «внутри» и фокус остаются за кнопкой.
    describe('alignTo', () => {
      const mountAligned = async () => {
        const block = document.createElement('div');
        block.getBoundingClientRect = () =>
          ({ top: 40, bottom: 120, left: 212, right: 600, width: 388, height: 80 }) as DOMRect;
        const button = document.createElement('button');
        button.getBoundingClientRect = () =>
          ({ top: 60, bottom: 96, left: 560, right: 590, width: 30, height: 36 }) as DOMRect;
        const sibling = document.createElement('button');
        block.append(button, sibling);
        document.body.append(block);
        const wrapper = mount(Menu, {
          props: {
            open: true,
            anchor: button,
            alignTo: block,
            variant: 'toolbar-wide',
            align: 'start',
            label: 'A',
          },
          slots: { default: () => h(MenuItem, () => 'Один') },
          attachTo: document.body,
        });
        await flushPromises();
        return { wrapper, button, sibling };
      };

      it('stands on the left edge of the block under the button', async () => {
        await mountAligned();

        expect((panelOf() as HTMLElement).style.left).toBe('212px');
        expect((panelOf() as HTMLElement).style.top).toBe(`${96 + 6}px`);
      });

      it('closes on a press on the block around the anchor, but not on the anchor', async () => {
        const { wrapper, button, sibling } = await mountAligned();

        button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        expect(wrapper.emitted('close')).toBeUndefined();

        sibling.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        expect(wrapper.emitted('close')?.[0]).toEqual(['outside']);
      });

      it('returns the focus to the button on Escape, not to the block', async () => {
        const { button } = await mountAligned();

        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await flushPromises();

        expect(document.activeElement).toBe(button);
      });
    });

    // Заголовка в панели нет (:450): чьё меню, говорит кнопка. Имя — `label`.
    it('draws no title in the panel and names the menu by its label', async () => {
      await mountBoardMore(makeMoreButton());
      const panel = panelOf() as HTMLElement;

      expect(panel.querySelector(`.${menuClassNames.header}`)).toBeNull();
      expect(panel.textContent).not.toContain('Доска «Разработка»');
      expect(panel).toHaveAccessibleName('Действия с доской');
    });

    // Лист на узком экране заголовок рисует (:1381): кнопки там не видно.
    it('shows the title in the sheet', async () => {
      await mountBoardMore(makeMoreButton(), { presentation: 'sheet' });
      const sheet = document.querySelector<HTMLElement>(`.${actionSheetClassNames.root}`);

      expect(sheet?.querySelector('[role="menu"]')).toHaveAccessibleName('Доска «Разработка»');
      expect(sheet?.querySelector(`.${actionSheetClassNames.title}`)?.textContent).toBe(
        'Доска «Разработка»',
      );
      expect(document.querySelector(`.${menuClassNames.panelToolbar}`)).toBeNull();
    });

    // Шапка остаётся ради «‹»: без неё из подменю мышью не вернуться.
    it('keeps the back button of a submenu without the title', async () => {
      const user = userEvent.setup();
      const onBack = vi.fn();
      await mountBoardMore({ x: 300, y: 200 }, { onBack });
      const panel = panelOf() as HTMLElement;

      expect(panel.querySelector(`.${menuClassNames.header}`)).not.toBeNull();
      expect(panel.querySelector(`.${menuClassNames.title}`)).toBeNull();
      // Заголовок не нарисован и в подменю — имя по-прежнему `label`.
      expect(panel).toHaveAccessibleName('Действия с доской');
      await user.click(itemNamed('Назад'));
      expect(onBack).toHaveBeenCalledTimes(1);
    });

    // Поведение у обликов общее: фокус на первый пункт, стрелки, Esc — на кнопку.
    it('keeps the anchor keyboard of the role', async () => {
      const user = userEvent.setup();
      const button = makeMoreButton();
      const wrapper = await mountBoardMore(button);

      expect(document.activeElement).toBe(itemNamed('Переименовать доску'));
      await user.keyboard('{ArrowUp}');
      expect(document.activeElement).toBe(itemNamed('Архивировать доску'));
      await user.keyboard('{Escape}');
      expect(wrapper.emitted('close')).toEqual([['escape']]);
      expect(document.activeElement).toBe(button);
    });
  });

  describe('лист снизу', () => {
    it('draws an action sheet with the title, items, back and note', async () => {
      const user = userEvent.setup();
      const onBack = vi.fn();
      const wrapper = mount(Menu, {
        props: {
          open: true,
          anchor: makeAnchor(),
          label: 'Действия с задачей',
          title: 'Перенести на доску',
          onBack,
          backLabel: 'Назад',
          note: 'Ключ не меняется',
          presentation: 'sheet',
        },
        slots: { default: () => h(MenuItem, null, () => 'OPS · Операции') },
        attachTo: document.body,
      });
      await flushPromises();

      // Пункты — в списке с ролью внутри листа `ActionSheet`; ручка-кнопка и
      // заголовок — над списком, вне роли (L3-24g).
      const sheet = document.querySelector(`.${actionSheetClassNames.root}`) as HTMLElement;
      const list = sheet.querySelector('[role="menu"]') as HTMLElement;
      expect(list.classList.contains(menuClassNames.sheetList)).toBe(true);
      expect(list).toHaveAccessibleName('Перенести на доску');
      // Имя — заголовок: `label` при нём не ставится, иначе его вытеснил бы `aria-labelledby`.
      expect(list.hasAttribute('aria-label')).toBe(false);
      expect(sheet.textContent).toContain('Перенести на доску');
      const handle = sheet.querySelector(`.${actionSheetClassNames.grabber}`) as HTMLElement;
      expect(handle.tagName).toBe('BUTTON');
      expect(handle.getAttribute('aria-expanded')).toBe('false');
      expect(handle).toHaveAccessibleName('Expand');
      expect(list.contains(handle)).toBe(false);
      expect(panelOf()).toBeNull();
      expect(itemNamed('OPS · Операции').classList.contains(actionSheetClassNames.item)).toBe(true);
      expect(document.querySelector(`.${menuClassNames.sheetNote}`)?.textContent?.trim()).toBe(
        'Ключ не меняется',
      );

      await user.click(itemNamed('Назад'));
      expect(onBack).toHaveBeenCalledTimes(1);
      expect(wrapper.emitted('close')).toBeUndefined();

      document.dispatchEvent(new Event('scroll'));
      expect(wrapper.emitted('close')).toBeUndefined();

      // Ревью «прототип», 4: у затемнения нет `stopDD` (:1393) — закрывает уже
      // нажатие, в том числе правой кнопкой (`_ddDoc`, :1916).
      const backdrop = document.querySelector(
        `.${menuClassNames.sheetBackdrop}`,
      ) as HTMLButtonElement;
      backdrop.dispatchEvent(new MouseEvent('mousedown', { button: 2, bubbles: true }));
      expect(wrapper.emitted('close')).toEqual([['outside']]);

      // С клавиатуры затемнение — кнопка «закрыть»: щелчок без нажатия.
      backdrop.click();
      expect(wrapper.emitted('close')).toEqual([['outside'], ['outside']]);
    });

    it('turns into a sheet on a narrow window by itself', async () => {
      vi.spyOn(window, 'matchMedia').mockImplementation(
        (query: string) =>
          ({
            matches: query === MENU_SHEET_MEDIA_QUERY,
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
          }) as unknown as MediaQueryList,
      );
      await mountMenu(makeAnchor());

      expect(panelOf()).toBeNull();
      expect(document.querySelector(`.${menuClassNames.sheetLayer}`)).not.toBeNull();
      expect(itemNamed('Открыть задачу').classList.contains(actionSheetClassNames.item)).toBe(true);
    });

    // Ревью «поведение», 2: Enter на «⋯» в узком окне, окно расширили — фокус
    // переходит на первый пункт панели, а не падает в `body`.
    it('keeps the focus in the menu when the sheet turns into a panel', async () => {
      refuseFocusWhileHidden();
      const media = installSheetMedia(true);
      await mountMenu(makeAnchor());
      expect(itemNamed('Открыть задачу').classList.contains(actionSheetClassNames.item)).toBe(true);
      expect(document.activeElement).toBe(itemNamed('Открыть задачу'));

      await media.set(false);

      expect(panelOf()).not.toBeNull();
      expect(document.activeElement).toBe(itemNamed('Открыть задачу'));
    });

    it('keeps the anchor keyboard in the sheet', async () => {
      const user = userEvent.setup();
      await mountMenu(makeAnchor(), { presentation: 'sheet' });

      expect(document.activeElement).toBe(itemNamed('Открыть задачу'));
      await user.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(itemNamed('Взять себе'));
    });
  });

  // Подсказка второй строкой — ось кита (решение владельца 15.09): погашенная доска
  // без колонок в подменю «Перенести на доску» объясняет причину и в панели, и в
  // листе, где `title` не показать. Проп и слот `#hint` доходят до пункта оба.
  describe('подсказка пункта', () => {
    const HINT = 'В доске нет колонок — задачу принять некуда';
    const boardItems = (viaSlot: boolean) => (): VNodeChild[] => [
      h(MenuItem, { disabled: true }, () => 'DEV · текущая'),
      viaSlot
        ? h(MenuItem, { disabled: true }, { default: () => 'ARC · Архив', hint: () => HINT })
        : h(MenuItem, { disabled: true, hint: HINT }, () => 'ARC · Архив'),
      h(MenuItem, null, () => 'OPS · Операции'),
    ];

    const views = {
      panel: {
        item: popupClassNames.item,
        text: popupClassNames.itemText,
        label: popupClassNames.itemLabel,
        hint: popupClassNames.itemHint,
      },
      sheet: {
        item: actionSheetClassNames.item,
        text: actionSheetClassNames.itemText,
        label: actionSheetClassNames.itemLabel,
        hint: actionSheetClassNames.itemHint,
      },
    };

    it.each([
      ['panel', 'prop'],
      ['panel', 'slot'],
      ['sheet', 'prop'],
      ['sheet', 'slot'],
    ] as const)(
      'draws the hint of a disabled item as a second line and reads it in the %s (%s)',
      async (presentation, source) => {
        const { item: itemClass, text, label, hint: hintClass } = views[presentation];
        const user = userEvent.setup();
        await mountMenu(makeAnchor(), { items: boardItems(source === 'slot'), presentation });

        const hint = document.querySelector(`.${hintClass}`) as HTMLElement;
        const item = hint.closest('[role="menuitem"]') as HTMLElement;

        expect(hint.textContent?.trim()).toBe(HINT);
        expect(item.classList.contains(itemClass)).toBe(true);
        expect(item.getAttribute('aria-disabled')).toBe('true');
        expect(item).toHaveAccessibleName('ARC · Архив');
        expect(hint.parentElement?.className).toBe(text);
        expect(hint.parentElement?.parentElement).toBe(item);
        expect(hint.closest(`.${label}`)).toBeNull();
        expect(item.getAttribute('aria-describedby')).toBe(hint.id);

        // Фокус открытия — на единственном доступном пункте; стрелка вверх встаёт
        // на погашенный, и скринридер читает причину.
        expect(document.activeElement).toBe(itemNamed('OPS · Операции'));
        await user.keyboard('{ArrowUp}');
        expect(document.activeElement).toBe(item);
        expect(item).toHaveAccessibleDescription(HINT);

        // Пункт без подсказки — прежняя разметка.
        const plain = itemNamed('OPS · Операции');
        expect([...plain.children].map((child) => child.className)).toEqual([label]);
        expect(plain.hasAttribute('aria-describedby')).toBe(false);
      },
    );
  });

  describe('группы выбора (K-53)', () => {
    const radioNamed = (name: string): HTMLElement =>
      Array.from(document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')).find(
        (node) => node.textContent?.trim() === name,
      ) as HTMLElement;
    const groupNamed = (name: string): HTMLElement =>
      Array.from(document.querySelectorAll<HTMLElement>('[role="group"]')).find(
        (node) =>
          document
            .getElementById(node.getAttribute('aria-labelledby') ?? '')
            ?.textContent?.trim() === name,
      ) as HTMLElement;
    const sortItems = (): VNodeChild[] => [
      h(MenuGroup, { label: 'Поле' }, () => [
        h(MenuItem, { checked: false }, () => 'Создана'),
        h(MenuItem, { checked: true }, () => 'Название'),
      ]),
      h(MenuGroup, null, {
        label: () => 'Порядок',
        default: () => [
          h(MenuItem, { checked: true }, () => 'А → Я'),
          h(MenuItem, { checked: false }, () => 'Я → А'),
        ],
      }),
    ];

    it.each(['panel', 'sheet'] as const)(
      'names each group by its label and marks one radio item in the %s',
      async (presentation) => {
        await mountMenu(makeAnchor(), { items: sortItems, presentation });

        const field = groupNamed('Поле');
        expect(groupNamed('Порядок')).toBeTruthy();
        expect(
          Array.from(field.querySelectorAll('[role="menuitemradio"]')).map((item) => [
            item.textContent?.trim(),
            item.getAttribute('aria-checked'),
          ]),
        ).toEqual([
          ['Создана', 'false'],
          ['Название', 'true'],
        ]);
        expect(radioNamed('А → Я').getAttribute('aria-checked')).toBe('true');
        expect(field.querySelector('[role="menuitem"]')).toBeNull();
        const label = document.getElementById(field.getAttribute('aria-labelledby') ?? '');
        expect(label?.classList.contains(menuClassNames.groupLabel)).toBe(true);
        expect(label?.classList.contains(menuClassNames.groupLabelSheet)).toBe(
          presentation === 'sheet',
        );
        // ✓ — только у отмеченного, колонка — у каждого пункта выбора.
        expect(radioNamed('Название').querySelector(`.${checkClassNames.slot} svg`)).not.toBeNull();
        expect(radioNamed('Создана').querySelector(`.${checkClassNames.slot}`)).not.toBeNull();
        expect(radioNamed('Создана').querySelector(`.${checkClassNames.slot} svg`)).toBeNull();
      },
    );

    it('walks the arrows across both groups, skipping the labels', async () => {
      const user = userEvent.setup();
      await mountMenu(makeAnchor(), { items: sortItems, presentation: 'panel' });

      expect(document.activeElement).toBe(radioNamed('Создана'));
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(document.activeElement).toBe(radioNamed('А → Я'));
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(document.activeElement).toBe(radioNamed('Создана'));
    });

    it('chooses a radio item with a click and asks to close', async () => {
      const user = userEvent.setup();
      const onChoose = vi.fn();
      const wrapper = await mountMenu(makeAnchor(), {
        presentation: 'panel',
        items: () => [
          h(MenuGroup, { label: 'Порядок' }, () => [
            h(MenuItem, { checked: false, onClick: onChoose }, () => 'Я → А'),
          ]),
        ],
      });

      await user.click(radioNamed('Я → А'));

      expect(onChoose).toHaveBeenCalledTimes(1);
      expect(wrapper.emitted('close')?.at(-1)).toEqual(['select']);
    });
  });

  // Фильтр «Приоритет» доски и «Задач» (K-53, MenuPanel `multi`): отмечают
  // несколько уровней — пункты-флажки.
  describe('флажки мультивыбора (K-53)', () => {
    const checkboxNamed = (name: string): HTMLElement =>
      Array.from(document.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')).find(
        (node) => node.textContent?.trim() === name,
      ) as HTMLElement;
    const plainNamed = (name: string): HTMLElement =>
      Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
        (node) => node.textContent?.trim() === name,
      ) as HTMLElement;
    const filterItems = (): VNodeChild[] => [
      h(MenuItem, null, () => 'Все'),
      h(MenuItem, { checkRole: 'checkbox', checked: false }, () => 'Без приоритета'),
      h(MenuItem, { checkRole: 'checkbox', checked: true }, () => 'Наивысший'),
      h(MenuItem, { checkRole: 'checkbox', checked: true }, () => 'Высокий'),
    ];

    it.each(['panel', 'sheet'] as const)(
      'reads the items as checkboxes with the check column in the %s',
      async (presentation) => {
        await mountMenu(makeAnchor(), { items: filterItems, presentation });

        expect(
          Array.from(document.querySelectorAll('[role="menuitemcheckbox"]')).map((item) => [
            item.textContent?.trim(),
            item.getAttribute('aria-checked'),
          ]),
        ).toEqual([
          ['Без приоритета', 'false'],
          ['Наивысший', 'true'],
          ['Высокий', 'true'],
        ]);
        expect(document.querySelector('[role="menuitemradio"]')).toBeNull();
        expect(
          checkboxNamed('Высокий').querySelector(`.${checkClassNames.slot} svg`),
        ).not.toBeNull();
        expect(
          checkboxNamed('Без приоритета').querySelector(`.${checkClassNames.slot}`),
        ).not.toBeNull();
        expect(
          checkboxNamed('Без приоритета').querySelector(`.${checkClassNames.slot} svg`),
        ).toBeNull();
      },
    );

    it('walks the arrows across plain items and checkboxes', async () => {
      const user = userEvent.setup();
      await mountMenu(makeAnchor(), { items: filterItems, presentation: 'panel' });

      expect(document.activeElement).toBe(plainNamed('Все'));
      await user.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(checkboxNamed('Без приоритета'));
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(document.activeElement).toBe(checkboxNamed('Высокий'));
      await user.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(plainNamed('Все'));
      await user.keyboard('{ArrowUp}');
      expect(document.activeElement).toBe(checkboxNamed('Высокий'));
    });

    it('toggles a checkbox with a click, Enter or Space and keeps the menu open', async () => {
      const user = userEvent.setup();
      const onToggle = vi.fn();
      const wrapper = await mountMenu(makeAnchor(), {
        presentation: 'panel',
        items: () => [
          h(MenuItem, { checkRole: 'checkbox', checked: false, onClick: onToggle }, () => 'Низкий'),
          h(MenuItem, null, () => 'Сбросить'),
        ],
      });
      const low = checkboxNamed('Низкий');

      await user.click(low);
      expect(document.activeElement).toBe(low);
      await user.keyboard('{Enter}');
      await user.keyboard(' ');

      expect(onToggle).toHaveBeenCalledTimes(3);
      expect(wrapper.emitted('close')).toBeUndefined();
      // Обычный пункт рядом закрывает, как прежде.
      await user.click(plainNamed('Сбросить'));
      expect(wrapper.emitted('close')?.at(-1)).toEqual(['select']);
    });
  });

  describe('useContextMenuPoint', () => {
    const pointerDown = (target: Element, pointerType: string): void => {
      const event = new Event('pointerdown', { bubbles: true });
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      target.dispatchEvent(event);
    };

    const mountCard = async () => {
      const onPoint = vi.fn<(point: MenuPoint | null) => void>();
      const Card = defineComponent({
        setup() {
          // biome-ignore lint/correctness/useHookAtTopLevel: это `setup` компонента — место композиции; правило видит только вложенную функцию
          const contextPoint = useContextMenuPoint();
          return () =>
            h(
              'div',
              {
                'data-testid': 'card',
                onContextmenu: (event: MouseEvent) => onPoint(contextPoint(event)),
              },
              'Карточка',
            );
        },
      });
      mount(Card, { attachTo: document.body });
      await flushPromises();
      return {
        onPoint,
        card: document.querySelector('[data-testid="card"]') as HTMLElement,
      };
    };

    const contextMenu = (target: Element): MouseEvent => {
      const event = new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 40,
        clientY: 60,
      });
      target.dispatchEvent(event);
      return event;
    };

    it('opens for a mouse at the cursor and cancels the browser menu', async () => {
      const { onPoint, card } = await mountCard();

      pointerDown(card, 'mouse');
      const event = contextMenu(card);

      expect(onPoint).toHaveBeenCalledWith({ x: 40, y: 60 });
      expect(event.defaultPrevented).toBe(true);
    });

    it('opens for a pen', async () => {
      const { onPoint, card } = await mountCard();

      pointerDown(card, 'pen');
      contextMenu(card);

      expect(onPoint).toHaveBeenCalledWith({ x: 40, y: 60 });
    });

    it('ignores a touch and leaves the browser menu alone', async () => {
      const { onPoint, card } = await mountCard();

      pointerDown(card, 'touch');
      const event = contextMenu(card);

      expect(onPoint).toHaveBeenCalledWith(null);
      expect(event.defaultPrevented).toBe(false);
    });

    it('ignores the context menu key', async () => {
      const { onPoint, card } = await mountCard();

      pointerDown(card, 'mouse');
      keydown('ContextMenu', card);
      const event = contextMenu(card);

      expect(onPoint).toHaveBeenCalledWith(null);
      expect(event.defaultPrevented).toBe(false);
    });
  });
});

/**
 * Протяжка указателем. jsdom не знает `PointerEvent` — мышиное событие с
 * `pointerId`, как в тестах ядра. Палец постоял перед отпусканием: броска нет.
 */
const swipe = async (target: Element, from: number, to: number): Promise<void> => {
  let time = 1000;
  const now = vi.spyOn(performance, 'now').mockImplementation(() => time);
  const pointer = (type: string, clientY: number): void => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    target.dispatchEvent(event);
  };
  pointer('pointerdown', from);
  time += 10;
  pointer('pointermove', (from + to) / 2);
  time += 10;
  pointer('pointermove', to);
  time += 200;
  pointer('pointerup', to);
  now.mockRestore();
  await flushPromises();
};

describe('Menu sheet detents and swipe (vue)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  const mountSheet = async (props: Record<string, unknown> = {}) => {
    const wrapper = mount(Menu, {
      props: {
        open: true,
        anchor: makeAnchor(),
        label: 'Действия с задачей',
        title: 'DEV-14',
        presentation: 'sheet' as const,
        ...props,
      },
      slots: {
        default: () => [h(MenuItem, null, () => 'Открыть'), h(MenuItem, null, () => 'В архив')],
      },
      attachTo: document.body,
    });
    await flushPromises();
    const surface = document.querySelector<HTMLElement>(`.${menuClassNames.sheet}`) as HTMLElement;
    const handle = surface.querySelector<HTMLButtonElement>(
      `.${sheetClassNames.grabber}`,
    ) as HTMLButtonElement;
    return { wrapper, surface, handle };
  };

  // L3-24g: нажатие на ручку переключает положение и меню не закрывает.
  it('toggles the detent on a press on the handle without closing', async () => {
    const user = userEvent.setup();
    const { wrapper, surface, handle } = await mountSheet({
      expandLabel: 'Развернуть',
      collapseLabel: 'Свернуть',
    });
    expect(surface.classList.contains(sheetClassNames.surfaceCollapsed)).toBe(true);

    await user.click(handle);

    expect(surface.classList.contains(sheetClassNames.surfaceExpanded)).toBe(true);
    expect(handle.getAttribute('aria-expanded')).toBe('true');
    expect(handle).toHaveAccessibleName('Свернуть');
    expect(wrapper.emitted('close')).toBeUndefined();
  });

  // L3-15: смахнутый вниз лист просит закрыться, как нажатие на затемнение.
  it('asks to close as outside once swiped down', async () => {
    const { wrapper, handle } = await mountSheet();

    await swipe(handle, 100, 260);

    expect(wrapper.emitted('close')).toEqual([['outside']]);
  });
});

// AMBT-402 (NF-27.8): чипы-тумблеры над списком листа, вне `role="menu"`.
describe('Menu sheetHeader (vue)', () => {
  const Filters = defineComponent({
    props: { presentation: { type: String as PropType<'sheet' | 'panel'>, default: 'sheet' } },
    emits: ['closed'],
    setup(props, { emit }) {
      const anchor = ref<HTMLElement | null>(null);
      const mine = ref(false);
      const submenu = ref(false);
      const header = (): VNodeChild =>
        h(MenuGroup, { label: 'Быстрые фильтры' }, () => [
          h(
            Button,
            {
              size: 'compact',
              active: mine.value,
              onClick: () => {
                mine.value = !mine.value;
              },
            },
            () => 'Мои',
          ),
          h(Button, { size: 'compact', active: false }, () => 'Обновлённые недавно'),
        ]);
      return () => [
        h(
          'button',
          {
            type: 'button',
            onClick: (event: MouseEvent) => {
              anchor.value = event.currentTarget as HTMLElement;
            },
          },
          'Фильтры',
        ),
        h(
          Menu,
          {
            open: anchor.value !== null,
            anchor: anchor.value,
            label: 'Фильтры',
            title: 'Фильтры',
            presentation: props.presentation,
            onBack: submenu.value
              ? () => {
                  submenu.value = false;
                }
              : undefined,
            onClose: (reason: string) => {
              emit('closed', reason);
              anchor.value = null;
            },
          },
          {
            default: () =>
              submenu.value
                ? h(MenuItem, null, () => 'Все')
                : [
                    h(
                      MenuItem,
                      {
                        submenu: true,
                        onClick: () => {
                          submenu.value = true;
                        },
                      },
                      () => 'Исполнитель',
                    ),
                    h(MenuItem, null, () => 'Заблокированные'),
                  ],
            ...(submenu.value ? {} : { sheetHeader: header }),
          },
        ),
      ];
    },
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  const byRole = (role: string, text: string): HTMLElement =>
    [...document.querySelectorAll<HTMLElement>(role)].find(
      (node) => node.textContent?.trim() === text,
    ) as HTMLElement;
  const button = (text: string) => byRole('button:not([role])', text);
  const item = (text: string) => byRole('[role="menuitem"]', text);

  const open = async (props: Record<string, unknown> = {}) => {
    const user = userEvent.setup();
    const wrapper = mount(Filters, { props, attachTo: document.body });
    await user.click(button('Фильтры'));
    await flushPromises();
    return { user, wrapper };
  };

  it('draws between the title and the list, outside the menu role', async () => {
    await open();

    const header = document.querySelector(`.${menuClassNames.sheetHeader}`);
    const menu = document.querySelector('[role="menu"]');
    expect(header?.previousElementSibling).toHaveClass(actionSheetClassNames.title);
    expect(header?.nextElementSibling).toBe(menu);
    expect(menu?.querySelector('[role="group"]')).toBeNull();
    expect(header?.querySelector('[role="group"]')).toHaveAccessibleName('Быстрые фильтры');
  });

  it('draws nothing in the panel', async () => {
    await open({ presentation: 'panel' });

    expect(document.querySelector('[role="menu"]')).not.toBeNull();
    expect(document.querySelector(`.${menuClassNames.sheetHeader}`)).toBeNull();
  });

  it('walks with Tab, toggles a chip and keeps the menu', async () => {
    const { user, wrapper } = await open();
    expect(item('Исполнитель')).toHaveFocus();

    await user.tab({ shift: true });
    expect(button('Обновлённые недавно')).toHaveFocus();
    await user.tab({ shift: true });
    expect(button('Мои')).toHaveFocus();
    await user.keyboard(' ');
    await flushPromises();
    expect(button('Мои')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Мои')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(item('Исполнитель')).toHaveFocus();
    expect(wrapper.emitted('closed')).toBeUndefined();
  });

  it('closes on Escape from a chip and returns the focus to the anchor', async () => {
    const { user, wrapper } = await open();
    button('Мои').focus();

    await user.keyboard('{Escape}');
    await flushPromises();

    expect(wrapper.emitted('closed')).toEqual([['escape']]);
    expect(button('Фильтры')).toHaveFocus();
  });

  it('leaves with the consumer in a submenu, the focus stays in the list', async () => {
    const { user } = await open();

    await user.click(item('Исполнитель'));
    await flushPromises();

    expect(document.querySelector(`.${menuClassNames.sheetHeader}`)).toBeNull();
    expect(item('Все')).toHaveFocus();
  });
});
