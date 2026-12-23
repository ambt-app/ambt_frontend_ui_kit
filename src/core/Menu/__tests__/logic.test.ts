import { afterEach, describe, expect, it, vi } from 'vitest';
import { popoverClassNames } from '../../Popover/classNames';
import { MENU_BACK_ATTRIBUTE, menuClassNames } from '../classNames';
import {
  isMenuFocusLost,
  isMenuPoint,
  isSameMenuPlan,
  listMenuItems,
  MENU_SHEET_MEDIA_QUERY,
  resolveContextMenuInput,
  resolveContextMenuPoint,
  resolveMenuArrowTarget,
  resolveMenuGroupView,
  resolveMenuInitialFocus,
  resolveMenuItemView,
  resolveMenuPortalTarget,
  resolveMenuPresentation,
  resolveMenuView,
  shouldMenuCloseOnClick,
} from '../logic';

/**
 * Панель с пунктами: `off:` — нативный `disabled`, `aria-off:` — погашенный без
 * потери фокуса (так гасит `MenuItem`), `sub:` — с подменю, `back` — «‹».
 */
const panelWith = (...labels: string[]): HTMLElement => {
  const panel = document.createElement('div');
  panel.setAttribute('role', 'menu');
  for (const label of labels) {
    const button = document.createElement('button');
    button.setAttribute('role', 'menuitem');
    if (label === 'back') {
      button.setAttribute(MENU_BACK_ATTRIBUTE, '');
    }
    if (label.startsWith('off:')) {
      button.disabled = true;
    }
    if (label.startsWith('aria-off:')) {
      button.setAttribute('aria-disabled', 'true');
    }
    if (label.startsWith('sub:')) {
      button.setAttribute('aria-haspopup', 'menu');
    }
    button.textContent = label;
    panel.append(button);
  }
  document.body.append(panel);
  return panel;
};

const item = (panel: HTMLElement, label: string): HTMLElement =>
  Array.from(panel.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
    (node) => node.textContent === label,
  ) as HTMLElement;

describe('Menu core', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('tells a point from an element', () => {
    expect(isMenuPoint({ x: 1, y: 2 })).toBe(true);
    expect(isMenuPoint(document.createElement('button'))).toBe(false);
  });

  // Граница — та же запись, что у каркаса кита и прототипа :1911.
  it('resolves the presentation by the sheet query only in auto', () => {
    expect(MENU_SHEET_MEDIA_QUERY).toBe('(max-width: 767px)');
    expect(resolveMenuPresentation('auto', true)).toBe('sheet');
    expect(resolveMenuPresentation('auto', false)).toBe('panel');
    expect(resolveMenuPresentation('panel', true)).toBe('panel');
    expect(resolveMenuPresentation('sheet', false)).toBe('sheet');
  });

  describe('resolveMenuView', () => {
    // Поверхность — панель поповера, своё поверх неё.
    it('composes the popover surface with the menu class and the consumer class', () => {
      const view = resolveMenuView({ presentation: 'panel', className: 'board-menu' });

      expect(view.panelClassName).toBe(
        `${popoverClassNames.panel} ${menuClassNames.panel} board-menu`,
      );
      expect(view.showHeader).toBe(false);
      expect(view.isSheet).toBe(false);
    });

    it('shows the header for a title or a back button', () => {
      expect(resolveMenuView({ presentation: 'panel', hasTitle: true }).showHeader).toBe(true);
      expect(resolveMenuView({ presentation: 'panel', hasBack: true }).showHeader).toBe(true);
    });

    // У листа заголовок рисует `ActionSheet`, а возврат — пункт листа.
    it('leaves the header to the action sheet in the sheet presentation', () => {
      const view = resolveMenuView({ presentation: 'sheet', hasTitle: true, hasBack: true });

      expect(view.showHeader).toBe(false);
      expect(view.showBack).toBe(true);
      expect(view.isSheet).toBe(true);
    });

    // Облик «Ещё ▾» (прототип :450): модификатор поверхности и без заголовка в
    // панели; шапка остаётся ради «‹» подменю.
    it('marks the toolbar panel and hides its title in the panel', () => {
      const view = resolveMenuView({
        presentation: 'panel',
        variant: 'toolbar',
        hasTitle: true,
        className: 'board-menu',
      });

      expect(view.panelClassName).toBe(
        `${popoverClassNames.panel} ${menuClassNames.panel} ${menuClassNames.panelToolbar} board-menu`,
      );
      expect(view.showTitle).toBe(false);
      expect(view.showHeader).toBe(false);
      expect(
        resolveMenuView({
          presentation: 'panel',
          variant: 'toolbar',
          hasTitle: true,
          hasBack: true,
        }).showHeader,
      ).toBe(true);
    });

    // CH-10.5.3: широкий облик оформлен как `toolbar` (тот же модификатор поверхности),
    // ширину задаёт план, а не стиль.
    it('marks the wide toolbar panel as the toolbar one and hides its title in the panel', () => {
      const view = resolveMenuView({
        presentation: 'panel',
        variant: 'toolbar-wide',
        hasTitle: true,
      });

      expect(view.panelClassName).toBe(
        `${popoverClassNames.panel} ${menuClassNames.panel} ${menuClassNames.panelToolbar} ${menuClassNames.panelToolbarWide}`,
      );
      expect(
        resolveMenuView({ presentation: 'panel', variant: 'toolbar' }).panelClassName,
      ).not.toContain(menuClassNames.panelToolbarWide);
      expect(view.showTitle).toBe(false);
      expect(view.showHeader).toBe(false);
      expect(
        resolveMenuView({ presentation: 'sheet', variant: 'toolbar-wide', hasTitle: true })
          .showTitle,
      ).toBe(true);
    });

    // Заголовок облика `toolbar` — только в листе (:1381): кнопки там не видно.
    it('keeps the toolbar title in the sheet', () => {
      const view = resolveMenuView({ presentation: 'sheet', variant: 'toolbar', hasTitle: true });

      expect(view.showTitle).toBe(true);
    });

    it('defaults to the context panel', () => {
      const view = resolveMenuView({ presentation: 'panel', hasTitle: true });

      expect(view.panelClassName).not.toContain(menuClassNames.panelToolbar);
      expect(view.showTitle).toBe(true);
    });
  });

  describe('resolveMenuItemView', () => {
    it('marks a submenu item with a chevron and aria-haspopup', () => {
      expect(resolveMenuItemView({ submenu: true })).toStrictEqual({
        showChevron: true,
        chevronClassName: menuClassNames.chevron,
        ariaHaspopup: 'menu',
        ariaExpanded: false,
      });
    });

    it('keeps the consumer trailing slot instead of the chevron', () => {
      expect(resolveMenuItemView({ submenu: true, hasTrailing: true }).showChevron).toBe(false);
    });

    it('adds nothing to a plain item', () => {
      const view = resolveMenuItemView({});

      expect(view.showChevron).toBe(false);
      expect(view.ariaHaspopup).toBeUndefined();
      expect(view.ariaExpanded).toBeUndefined();
    });
  });

  it('compares plans by value', () => {
    const plan = { left: 1, top: 2, bottom: 3, width: 4, maxHeight: 5, placement: 'top' as const };

    expect(isSameMenuPlan(plan, { ...plan })).toBe(true);
    expect(isSameMenuPlan(plan, { ...plan, top: 9 })).toBe(false);
    expect(isSameMenuPlan(null, plan)).toBe(false);
    expect(isSameMenuPlan(null, null)).toBe(true);
  });

  describe('resolveMenuPortalTarget', () => {
    it('follows the anchor into its dialog', () => {
      const dialog = document.createElement('dialog');
      const anchor = document.createElement('button');
      dialog.append(anchor);
      document.body.append(dialog);

      expect(resolveMenuPortalTarget(anchor)).toBe(dialog);
    });

    // У точки элемента нет — берётся тот, что под курсором.
    it('follows the element under the point into its dialog', () => {
      const dialog = document.createElement('dialog');
      const card = document.createElement('div');
      dialog.append(card);
      document.body.append(dialog);
      const elementFromPoint = vi.fn(() => card);
      Object.defineProperty(document, 'elementFromPoint', {
        configurable: true,
        value: elementFromPoint,
      });
      try {
        expect(resolveMenuPortalTarget({ x: 10, y: 20 })).toBe(dialog);
        expect(elementFromPoint).toHaveBeenCalledWith(10, 20);
      } finally {
        Reflect.deleteProperty(document, 'elementFromPoint');
      }
    });

    it('falls back to the body without elementFromPoint', () => {
      expect(resolveMenuPortalTarget({ x: 10, y: 20 })).toBe(document.body);
    });
  });

  describe('клавиатура меню у якоря', () => {
    // Решение владельца 14.09 (WAI-ARIA APG): погашенный пункт в обходе. Кнопка
    // с нативным `disabled` — нет: фокус она не примет, и стрелка застряла бы.
    it('lists a disabled item for the arrows unless it is natively disabled', () => {
      const panel = panelWith('Open', 'aria-off:Archive', 'off:Native', 'Copy');

      expect(listMenuItems(panel).map((node) => node.textContent)).toStrictEqual([
        'Open',
        'aria-off:Archive',
        'Copy',
      ]);
    });

    // Первый доступный пункт; «‹» — не первым: в подменю пришли выбирать.
    // Погашенный — тоже не первым: открытие ведёт к действию.
    it('focuses the first enabled item, not the back button or a disabled one', () => {
      const panel = panelWith('back', 'aria-off:Todo', 'off:Native', 'Doing');

      expect(resolveMenuInitialFocus(panel)).toBe(item(panel, 'Doing'));
    });

    it('falls back to the back button when nothing else is enabled', () => {
      const panel = panelWith('back', 'aria-off:Todo');

      expect(resolveMenuInitialFocus(panel)).toBe(item(panel, 'back'));
    });

    // Доступных нет вовсе — фокус всё равно уходит в меню, на первый погашенный.
    it('falls back to the first disabled item when nothing is enabled', () => {
      const panel = panelWith('off:Native', 'aria-off:Todo', 'aria-off:Done');

      expect(resolveMenuInitialFocus(panel)).toBe(item(panel, 'aria-off:Todo'));
    });

    // По кругу (меню трекера, Menu.tsx:153–166) — и через погашенный пункт.
    it('cycles the arrows through a disabled item', () => {
      const panel = panelWith('Open', 'aria-off:Locked', 'off:Native', 'Archive');
      item(panel, 'Open').focus();

      expect(
        resolveMenuArrowTarget({ key: 'ArrowDown', defaultPrevented: false }, panel, null),
      ).toBe(item(panel, 'aria-off:Locked'));
      item(panel, 'aria-off:Locked').focus();
      expect(
        resolveMenuArrowTarget({ key: 'ArrowDown', defaultPrevented: false }, panel, null),
      ).toBe(item(panel, 'Archive'));
      expect(resolveMenuArrowTarget({ key: 'ArrowUp', defaultPrevented: false }, panel, null)).toBe(
        item(panel, 'Open'),
      );
      item(panel, 'Archive').focus();
      expect(
        resolveMenuArrowTarget({ key: 'ArrowDown', defaultPrevented: false }, panel, null),
      ).toBe(item(panel, 'Open'));
    });

    it('enters from nowhere at the first or the last item', () => {
      const panel = panelWith('Open', 'Copy', 'Archive');

      expect(
        resolveMenuArrowTarget({ key: 'ArrowDown', defaultPrevented: false }, panel, null),
      ).toBe(item(panel, 'Open'));
      expect(resolveMenuArrowTarget({ key: 'ArrowUp', defaultPrevented: false }, panel, null)).toBe(
        item(panel, 'Archive'),
      );
    });

    // Стрелка в поле на странице — не меню.
    it('ignores arrows while the focus is elsewhere on the page', () => {
      const panel = panelWith('Open');
      const input = document.createElement('input');
      document.body.append(input);
      input.focus();

      expect(
        resolveMenuArrowTarget({ key: 'ArrowDown', defaultPrevented: false }, panel, null),
      ).toBeNull();
    });

    it('ignores other keys and handled presses', () => {
      const panel = panelWith('Open');

      expect(
        resolveMenuArrowTarget({ key: 'Tab', defaultPrevented: false }, panel, null),
      ).toBeNull();
      expect(
        resolveMenuArrowTarget({ key: 'ArrowDown', defaultPrevented: true }, panel, null),
      ).toBeNull();
    });

    it('treats the body as a lost focus', () => {
      const panel = panelWith('Open');

      expect(isMenuFocusLost(panel)).toBe(true);
      item(panel, 'Open').focus();
      expect(isMenuFocusLost(panel)).toBe(false);
    });
  });

  describe('shouldMenuCloseOnClick', () => {
    const click = (target: Element, defaultPrevented = false) => ({ target, defaultPrevented });

    it('closes on an enabled item', () => {
      const panel = panelWith('Open');
      const label = document.createElement('span');
      item(panel, 'Open').append(label);

      expect(shouldMenuCloseOnClick(click(label), panel)).toBe(true);
    });

    // Подменю подменяет содержимое (:2368–2369), «‹» возвращает (:2399).
    it('keeps the menu for a submenu item and the back button', () => {
      const panel = panelWith('sub:Move', 'back');

      expect(shouldMenuCloseOnClick(click(item(panel, 'sub:Move')), panel)).toBe(false);
      expect(shouldMenuCloseOnClick(click(item(panel, 'back')), panel)).toBe(false);
    });

    // Ревью «поведение», 3: `aria-haspopup="dialog"` — модалка поверх, а не
    // подменю. Меню под ней оставаться незачем.
    it('closes on an item that opens a dialog and keeps it for aria-haspopup="true"', () => {
      const panel = panelWith('Rename', 'More');
      item(panel, 'Rename').setAttribute('aria-haspopup', 'dialog');
      item(panel, 'More').setAttribute('aria-haspopup', 'true');

      expect(shouldMenuCloseOnClick(click(item(panel, 'Rename')), panel)).toBe(true);
      expect(shouldMenuCloseOnClick(click(item(panel, 'More')), panel)).toBe(false);
    });

    it('keeps the menu for a disabled item, a handled click and a click off items', () => {
      const panel = panelWith('off:Archive', 'aria-off:Move', 'Open');
      const note = document.createElement('div');
      panel.append(note);

      expect(shouldMenuCloseOnClick(click(item(panel, 'off:Archive')), panel)).toBe(false);
      expect(shouldMenuCloseOnClick(click(item(panel, 'aria-off:Move')), panel)).toBe(false);
      expect(shouldMenuCloseOnClick(click(item(panel, 'Open'), true), panel)).toBe(false);
      expect(shouldMenuCloseOnClick(click(note), panel)).toBe(false);
    });
  });

  describe('правило контекстного меню (прототип :2211, :2214, :2221)', () => {
    const event = (pointerType?: string, defaultPrevented = false) => ({
      clientX: 120,
      clientY: 340,
      defaultPrevented,
      pointerType,
    });

    it('opens for the mouse and the pen at the cursor', () => {
      expect(resolveContextMenuPoint(event('mouse'), null)).toStrictEqual({ x: 120, y: 340 });
      expect(resolveContextMenuPoint(event('pen'), null)).toStrictEqual({ x: 120, y: 340 });
    });

    it('does not open for a touch', () => {
      expect(resolveContextMenuPoint(event('touch'), null)).toBeNull();
    });

    // Движок без `pointerType` у `contextmenu` — решает последний pointerdown.
    it('falls back to the last pointer when the event has no pointer type', () => {
      expect(resolveContextMenuPoint(event(undefined), 'touch')).toBeNull();
      expect(resolveContextMenuPoint(event(''), 'touch')).toBeNull();
      expect(resolveContextMenuPoint(event(undefined), 'pen')).toStrictEqual({ x: 120, y: 340 });
    });

    // Клавиатурного открытия нет (решение владельца 14.09).
    it('does not open from the keyboard', () => {
      expect(resolveContextMenuInput({ pointerType: 'mouse' }, 'keyboard')).toBe('keyboard');
      expect(resolveContextMenuPoint(event('mouse'), 'keyboard')).toBeNull();
    });

    // Прототип отсекает только касание: неизвестный ввод открывает.
    it('opens when nothing is known about the input', () => {
      expect(resolveContextMenuPoint(event(undefined), null)).toStrictEqual({ x: 120, y: 340 });
    });

    it('does not open for an event a nested menu already took', () => {
      expect(resolveContextMenuPoint(event('mouse', true), null)).toBeNull();
    });
  });
});

describe('groups and radio items (K-53)', () => {
  it('lists radio items with the plain ones and closes on choosing one', () => {
    const panel = document.createElement('div');
    const group = document.createElement('div');
    group.setAttribute('role', 'group');
    const label = document.createElement('span');
    label.textContent = 'Поле';
    group.append(label);
    for (const text of ['Создана', 'Название']) {
      const item = document.createElement('button');
      item.setAttribute('role', 'menuitemradio');
      item.textContent = text;
      group.append(item);
    }
    const plain = document.createElement('button');
    plain.setAttribute('role', 'menuitem');
    plain.textContent = 'Сбросить';
    panel.append(group, plain);

    expect(listMenuItems(panel).map((node) => node.textContent)).toStrictEqual([
      'Создана',
      'Название',
      'Сбросить',
    ]);
    const radio = group.querySelector('button') as HTMLElement;
    expect(shouldMenuCloseOnClick({ defaultPrevented: false, target: radio }, panel)).toBe(true);
    expect(shouldMenuCloseOnClick({ defaultPrevented: false, target: label }, panel)).toBe(false);
  });

  // Фильтр «Приоритет» (K-53): флажки ходят стрелками вместе с остальными, а
  // выбор флажка меню не закрывает — значений отмечают несколько.
  it('lists checkbox items and keeps the menu open on choosing one', () => {
    const panel = document.createElement('div');
    document.body.append(panel);
    const make = (text: string, role: string): HTMLElement => {
      const item = document.createElement('button');
      item.setAttribute('role', role);
      if (role === 'menuitemcheckbox') {
        item.setAttribute('aria-checked', 'false');
      }
      item.textContent = text;
      panel.append(item);
      return item;
    };
    const all = make('Все', 'menuitem');
    const none = make('Без приоритета', 'menuitemcheckbox');
    const high = make('Высокий', 'menuitemcheckbox');

    expect(listMenuItems(panel)).toStrictEqual([all, none, high]);
    expect(resolveMenuInitialFocus(panel)).toBe(all);
    none.focus();
    expect(resolveMenuArrowTarget({ key: 'ArrowDown', defaultPrevented: false }, panel, null)).toBe(
      high,
    );
    high.focus();
    expect(resolveMenuArrowTarget({ key: 'ArrowDown', defaultPrevented: false }, panel, null)).toBe(
      all,
    );
    expect(shouldMenuCloseOnClick({ defaultPrevented: false, target: high }, panel)).toBe(false);
    expect(shouldMenuCloseOnClick({ defaultPrevented: false, target: all }, panel)).toBe(true);
    panel.remove();
  });

  it('switches the group label to the sheet look in a sheet', () => {
    expect(resolveMenuGroupView({ presentation: 'panel', className: 'org' })).toEqual({
      className: `${menuClassNames.group} org`,
      labelClassName: menuClassNames.groupLabel,
      role: 'group',
    });
    expect(resolveMenuGroupView({ presentation: 'sheet' }).labelClassName).toBe(
      `${menuClassNames.groupLabel} ${menuClassNames.groupLabelSheet}`,
    );
  });
});
