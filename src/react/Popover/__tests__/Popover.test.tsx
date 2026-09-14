import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { popoverClassNames } from '../../../core';
import { Drawer } from '../../Drawer';
import { Select } from '../../Select';
import { Popover } from '../Popover';

/** Якорь с настоящим прямоугольником: jsdom раскладки не считает, все нули. */
const makeAnchor = (parent: HTMLElement = document.body): HTMLButtonElement => {
  const anchor = document.createElement('button');
  anchor.type = 'button';
  anchor.textContent = 'Доска';
  anchor.getBoundingClientRect = () =>
    ({ top: 100, bottom: 140, left: 300, right: 420, width: 120, height: 40 }) as DOMRect;
  parent.append(anchor);
  return anchor;
};

const layerOf = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`.${popoverClassNames.layer}`);

const renderPopover = (anchor: HTMLElement | null, open = true, onClose = vi.fn()) => {
  const ui = (nextOpen: boolean): ReactNode => (
    <Popover open={nextOpen} anchor={anchor} width={280} label="Выбор доски" onClose={onClose}>
      <button type="button">Бэклог</button>
    </Popover>
  );
  const view = render(ui(open));
  return { ...view, onClose, rerenderOpen: (next: boolean) => view.rerender(ui(next)) };
};

/**
 * Поповер внутри шторки, как в карточке задачи: якорь — плашка в теле шторки,
 * открытие — щелчком по ней, закрытие — потребителем по просьбе поповера.
 */
const InDrawer = ({
  onDrawerClose,
  onPopoverClose,
}: {
  onDrawerClose: () => void;
  onPopoverClose: (reason: string) => void;
}) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <Drawer open title="Задача" closeLabel="Закрыть" onClose={onDrawerClose}>
      <button type="button" onClick={(event) => setAnchor(event.currentTarget)}>
        Доска
      </button>
      <Popover
        open={anchor !== null}
        anchor={anchor}
        width={280}
        label="Выбор доски"
        onClose={(reason) => {
          onPopoverClose(reason);
          setAnchor(null);
        }}
      >
        <button type="button">Бэклог</button>
      </Popover>
    </Drawer>
  );
};

/**
 * Короткое имя узла с фокусом — для сообщения о том, куда фокус утёк из панели.
 */
const focusName = (node: Element | null): string =>
  node === null || node === document.body
    ? 'body'
    : `${node.tagName}: ${node.textContent?.replace(/\s+/g, ' ').trim() ?? ''}`;

/**
 * Шторка задачи, как её нашло ревью: поповер исполнителя над телом шторки, а в
 * подвале — ссылка «→ В архив». Именно до неё дотабывали сквозь открытый
 * поповер, пока фокус не держался внутри панели.
 */
const InDrawerWithFooter = () => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <Drawer
      open
      title="Задача"
      closeLabel="Закрыть"
      onClose={vi.fn()}
      actionsStart={<a href="#archive">→ В архив</a>}
      actions={<button type="button">Сохранить</button>}
    >
      <button type="button" onClick={(event) => setAnchor(event.currentTarget)}>
        Исполнитель
      </button>
      <Popover
        open={anchor !== null}
        anchor={anchor}
        width={280}
        label="Выбор исполнителя"
        onClose={() => setAnchor(null)}
      >
        <input aria-label="Поиск участника" />
        <button type="button">Аня</button>
        <button type="button">Борис</button>
      </Popover>
    </Drawer>
  );
};

/** Открытый поповер исполнителя в шторке с подвалом. */
const openAssignee = async (user: ReturnType<typeof userEvent.setup>) => {
  render(<InDrawerWithFooter />);
  await user.click(screen.getByRole('button', { name: 'Исполнитель' }));
  return {
    panel: screen.getByRole('dialog', { name: 'Выбор исполнителя' }),
    search: screen.getByLabelText('Поиск участника'),
    last: screen.getByRole('button', { name: 'Борис' }),
    archive: screen.getByRole('link', { name: '→ В архив' }),
  };
};

describe('Popover (react)', () => {
  afterEach(() => {
    // Сначала размонтировать: портал React снимает свой узел из `body` сам и
    // упал бы, найди он `body` уже вычищенным. Потом — якоря, добавленные руками.
    cleanup();
    document.body.innerHTML = '';
  });

  it('renders a labelled dialog into the body', () => {
    renderPopover(makeAnchor());

    expect(screen.getByRole('dialog', { name: 'Выбор доски' })).toBeInTheDocument();
    expect(layerOf()?.parentElement).toBe(document.body);
  });

  // Слой `fixed` перехватывает щелчки по всему экрану, поэтому закрытый поповер
  // обязан исчезать из DOM, а не прятаться стилями.
  it('renders nothing while closed', () => {
    renderPopover(makeAnchor(), false);

    expect(layerOf()).toBeNull();
  });

  it('renders nothing without an anchor to stand at', () => {
    renderPopover(null);

    expect(layerOf()).toBeNull();
  });

  // Портал в `body` из модалки не виден и не кликается: верхний слой у неё.
  it('stays inside the dialog that holds the anchor', () => {
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    renderPopover(makeAnchor(dialog));

    expect(layerOf()?.parentElement).toBe(dialog);
  });

  // Прототип :2628–2629: левый край по якорю, сверху — `r.bottom + 6`.
  it('places the panel 6px below the measured anchor', () => {
    renderPopover(makeAnchor());
    const panel = screen.getByRole('dialog');

    expect(panel.style.left).toBe('300px');
    expect(panel.style.top).toBe('146px');
    expect(panel.style.width).toBe('280px');
    // jsdom: окно 768 в высоту; 768 − 140 − 6 − 12.
    expect(panel.style.maxHeight).toBe('610px');
  });

  it('re-plans the panel on window resize', () => {
    const anchor = makeAnchor();
    renderPopover(anchor);
    anchor.getBoundingClientRect = () =>
      ({ top: 200, bottom: 240, left: 320, right: 440, width: 120, height: 40 }) as DOMRect;

    fireEvent(window, new Event('resize'));

    expect(screen.getByRole('dialog').style.top).toBe('246px');
  });

  // Поднимается слой целиком: перехватчик обязан лечь поверх всего под ним.
  it('raises the layer, not the panel, into the top layer', () => {
    const showPopover = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'showPopover', {
      configurable: true,
      value: showPopover,
    });
    try {
      renderPopover(makeAnchor());

      // Роль ищется по классу: заглушка не открывает слой, и UA-стиль jsdom
      // `[popover]:not(:popover-open)` прячет его от поиска по роли.
      expect(layerOf()).toHaveAttribute('popover', 'manual');
      expect(document.querySelector(`.${popoverClassNames.panel}`)).not.toHaveAttribute('popover');
      expect(showPopover).toHaveBeenCalledTimes(1);
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
    }
  });

  // Esc помечается обработанным: на `defaultPrevented` смотрит шторка (1674fde).
  it('asks to close on Escape and marks the key handled', () => {
    const { onClose } = renderPopover(makeAnchor());

    const notPrevented = fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(onClose).toHaveBeenCalledWith('escape');
    expect(notPrevented).toBe(false);
  });

  // Слушатель шторки висит на документе раньше; поповер ловит Esc на своём слое,
  // до документа, и первое нажатие уносит только его. Второе — шторку.
  it('takes the first Escape inside a Drawer', async () => {
    const user = userEvent.setup();
    const onDrawerClose = vi.fn();
    const onPopoverClose = vi.fn();
    render(<InDrawer onDrawerClose={onDrawerClose} onPopoverClose={onPopoverClose} />);

    await user.click(screen.getByRole('button', { name: 'Доска' }));
    expect(screen.getByRole('dialog', { name: 'Выбор доски' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(onPopoverClose).toHaveBeenCalledWith('escape');
    expect(screen.queryByRole('dialog', { name: 'Выбор доски' })).toBeNull();
    expect(onDrawerClose).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(onDrawerClose).toHaveBeenCalledTimes(1);
  });

  it('asks to close on a click that starts and ends on the layer', () => {
    const { onClose } = renderPopover(makeAnchor());
    const layer = layerOf() as HTMLElement;

    fireEvent.mouseDown(layer);
    fireEvent.click(layer);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('outside');
  });

  // Щелчок проглатывается: слой держится до `click`. Закрой он по нажатию —
  // `click` от пальца достался бы тому, что под ним (соседней плашке).
  it('keeps the layer through the press so the click lands on it', () => {
    const { onClose } = renderPopover(makeAnchor());
    const layer = layerOf() as HTMLElement;

    fireEvent.mouseDown(layer);

    expect(onClose).not.toHaveBeenCalled();
    expect(layerOf()).toBe(layer);
  });

  // Перехватчик не фокусируем: не отмени нажатие — фокус упал бы в `body`, а
  // круг табуляции ловит нажатия только изнутри слоя, и Tab оттуда ушёл бы на
  // страницу под открытым поповером. Нажатие в панели платформе не мешаем.
  it('cancels the press on the interceptor so the focus stays in the panel', () => {
    renderPopover(makeAnchor());
    const layer = layerOf() as HTMLElement;

    expect(fireEvent.mouseDown(layer)).toBe(false);
    expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Бэклог' }))).toBe(true);
  });

  // Выделение в поиске, отпущенное над перехватчиком: `click` приходит на
  // общего предка — слой, — но нажатие было в панели.
  it('ignores a click that started inside the panel', () => {
    const { onClose } = renderPopover(makeAnchor());

    fireEvent.mouseDown(screen.getByRole('button', { name: 'Бэклог' }));
    fireEvent.click(layerOf() as HTMLElement);
    fireEvent.click(screen.getByRole('button', { name: 'Бэклог' }));

    expect(onClose).not.toHaveBeenCalled();
  });

  // Фокус — на саму панель: у первого органа при программном фокусе
  // загоралось бы кольцо (правило шторки, поправка 5 к K1).
  it('moves the focus onto the panel by default', () => {
    renderPopover(makeAnchor());

    expect(screen.getByRole('dialog')).toHaveFocus();
  });

  it('moves the focus to initialFocus when given', () => {
    const anchor = makeAnchor();
    const WithSearch = () => {
      const searchRef = useRef<HTMLInputElement>(null);
      return (
        <Popover
          open
          anchor={anchor}
          width={280}
          label="Выбор доски"
          onClose={vi.fn()}
          initialFocus={searchRef}
        >
          <input ref={searchRef} aria-label="Поиск" />
        </Popover>
      );
    };
    render(<WithSearch />);

    expect(screen.getByLabelText('Поиск')).toHaveFocus();
  });

  // Дефект ревью: Tab с последнего органа управления в панели уводил фокус на
  // страницу под перехватчиком — до ссылки «→ В архив» в подвале шторки.
  it('keeps Tab from the last control inside the panel', async () => {
    const user = userEvent.setup();
    const { panel, search, last, archive } = await openAssignee(user);
    last.focus();

    // Пять шагов, а не один: до подвала ревью дотабывало не сразу. Без круга
    // фокус уходит в `body`, оттуда в шапку шторки и дальше по ней — на
    // четвёртом Tab он стоит на «→ В архив» под открытым поповером.
    const visited: (Element | null)[] = [];
    for (let step = 0; step < 5; step += 1) {
      await user.tab();
      visited.push(document.activeElement);
    }

    expect(visited.filter((node) => !panel.contains(node)).map(focusName)).toEqual([]);
    expect(visited).not.toContain(archive);
    expect(visited[0]).toBe(search);
  });

  it('keeps Shift+Tab from the first control inside the panel', async () => {
    const user = userEvent.setup();
    const { panel, search, last } = await openAssignee(user);
    search.focus();

    await user.tab({ shift: true });

    expect(last).toHaveFocus();
    expect(panel).toContainElement(document.activeElement as HTMLElement);
  });

  // Так поповер и открывается — фокус на самой панели. Назад отсюда платформа
  // ушла бы на органы управления шторки за спиной поповера.
  it('keeps Shift+Tab from the freshly opened panel inside it', async () => {
    const user = userEvent.setup();
    const { panel, last } = await openAssignee(user);
    expect(panel).toHaveFocus();

    await user.tab({ shift: true });

    expect(last).toHaveFocus();
  });

  // Круг замыкается только на краях: внутри порядок табуляции платформенный, и
  // вложенные виджеты со своей раскладкой фокуса работают как без поповера.
  it('leaves a step inside the panel to the platform', async () => {
    const user = userEvent.setup();
    const { search } = await openAssignee(user);
    search.focus();

    await user.tab();

    expect(screen.getByRole('button', { name: 'Аня' })).toHaveFocus();
  });

  // Поповер над поповером: портал уезжает из DOM, но синтетическое событие
  // React всплывает по дереву компонентов и приходит в слой внешнего. Круг
  // внешнего на чужое нажатие не отвечает — иначе Shift+Tab из середины
  // вложенной панели утаскивал бы фокус на его последний орган управления.
  it('leaves a Tab from a nested popover to that popover', async () => {
    const user = userEvent.setup();
    const outerAnchor = makeAnchor();
    const Nested = () => {
      const [inner, setInner] = useState<HTMLElement | null>(null);
      return (
        <Popover open anchor={outerAnchor} width={280} label="Внешний" onClose={vi.fn()}>
          <button type="button" onClick={(event) => setInner(event.currentTarget)}>
            Открыть вложенный
          </button>
          <button type="button">Хвост внешнего</button>
          <Popover
            open={inner !== null}
            anchor={inner}
            width={200}
            label="Вложенный"
            onClose={vi.fn()}
          >
            <button type="button">Первый</button>
            <button type="button">Средний</button>
          </Popover>
        </Popover>
      );
    };
    render(<Nested />);
    await user.click(screen.getByRole('button', { name: 'Открыть вложенный' }));
    screen.getByRole('button', { name: 'Средний' }).focus();

    await user.tab({ shift: true });

    expect(screen.getByRole('button', { name: 'Первый' })).toHaveFocus();
  });

  // В поповере одни надписи: уходить фокусу некуда, он остаётся на панели.
  it('keeps the focus on a panel with nothing tabbable inside', async () => {
    const user = userEvent.setup();
    render(
      <Popover open anchor={makeAnchor()} width={300} label="Срок" onClose={vi.fn()}>
        <span>Календарь</span>
      </Popover>,
    );
    const panel = screen.getByRole('dialog', { name: 'Срок' });
    expect(panel).toHaveFocus();

    await user.tab();

    expect(panel).toHaveFocus();
  });

  // Штатная пара кита (прототип :1146–1157): в модальной панели Esc —
  // единственный выход, и встроенный список не вправе его съесть. Своего
  // закрытия у списка на месте нет, а без `onOpenChange` он и наружу ничего не
  // сообщает — помеченное впустую нажатие заперло бы клавиатуру в панели.
  it('closes on Escape over an embedded select with nothing wired to it', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Popover open anchor={makeAnchor()} width={280} label="Исполнитель" onClose={onClose}>
        <Select embedded aria-label="Исполнитель" options={[{ value: 'anya', label: 'Аня' }]} />
      </Popover>,
    );
    screen.getByRole('combobox').focus();

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledWith('escape');
  });

  // Модальность объявлена: перехватчик не пускает мышь, круг табуляции — Tab.
  it('announces the panel as a modal dialog', () => {
    renderPopover(makeAnchor());

    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
  });

  it('returns the focus to the anchor on close', () => {
    const anchor = makeAnchor();
    anchor.focus();
    const { rerenderOpen } = renderPopover(anchor);
    expect(screen.getByRole('dialog')).toHaveFocus();

    rerenderOpen(false);

    expect(anchor).toHaveFocus();
  });

  // Потребитель, который рисует поповер условно, закрывает его размонтированием.
  it('returns the focus to the anchor when unmounted open', () => {
    const anchor = makeAnchor();
    const { unmount } = renderPopover(anchor);
    expect(screen.getByRole('dialog')).toHaveFocus();

    unmount();

    expect(anchor).toHaveFocus();
  });

  it('leaves the focus where the consumer moved it before closing', () => {
    const anchor = makeAnchor();
    const other = document.createElement('input');
    document.body.append(other);
    const { rerenderOpen } = renderPopover(anchor);
    other.focus();

    rerenderOpen(false);

    expect(other).toHaveFocus();
  });

  it('passes className and attributes to the panel', () => {
    render(
      <Popover
        open
        anchor={makeAnchor()}
        width={300}
        label="Срок"
        onClose={vi.fn()}
        className="task-pop"
        data-kind="due"
      >
        <span>Календарь</span>
      </Popover>,
    );
    const panel = screen.getByRole('dialog', { name: 'Срок' });

    expect(panel).toHaveClass(popoverClassNames.panel, 'task-pop');
    expect(panel).toHaveAttribute('data-kind', 'due');
    expect(layerOf()).not.toHaveClass('task-pop');
  });

  // Щелчок мимо проглатывается целиком. Портал всплывает по дереву React, а не
  // по DOM, и без остановки нажатие на перехватчик доходило бы до `onClick`
  // строки или `onPointerDown` карточки, в которых стоит якорь.
  it.each([
    ['pointerDown', 'pointerdown'],
    ['pointerUp', 'pointerup'],
    ['mouseDown', 'mousedown'],
    ['mouseUp', 'mouseup'],
    ['click', 'click'],
  ] as const)('keeps %s on the layer from its ancestors and the document', (fire, type) => {
    const onAncestor = vi.fn();
    const onDocument = vi.fn();
    document.addEventListener(type, onDocument);
    try {
      render(
        // biome-ignore lint/a11y/noStaticElementInteractions: зонд-предок, ловит всплытие по дереву React
        // biome-ignore lint/a11y/useKeyWithClickEvents: зонд-предок, клавиатура ему не нужна
        <div
          onPointerDown={onAncestor}
          onPointerUp={onAncestor}
          onMouseDown={onAncestor}
          onMouseUp={onAncestor}
          onClick={onAncestor}
        >
          <Popover open anchor={makeAnchor()} width={280} label="Выбор доски" onClose={vi.fn()}>
            <button type="button">Бэклог</button>
          </Popover>
        </div>,
      );

      fireEvent[fire](layerOf() as HTMLElement);

      expect(onAncestor).not.toHaveBeenCalled();
      expect(onDocument).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener(type, onDocument);
    }
  });

  // Останавливается только своё: щелчок в панели идёт обычным путём портала.
  it('lets a click inside the panel through', () => {
    const onDocument = vi.fn();
    document.addEventListener('click', onDocument);
    try {
      renderPopover(makeAnchor());

      fireEvent.click(screen.getByRole('button', { name: 'Бэклог' }));

      expect(onDocument).toHaveBeenCalledTimes(1);
    } finally {
      document.removeEventListener('click', onDocument);
    }
  });

  // Внутренний обработчик идёт первым: список, вложенный поповер, поле со своим
  // Esc закрывают своё и зовут preventDefault — поповер нажатие пропускает.
  it('leaves Escape to a handler inside the panel that took it', () => {
    const onClose = vi.fn();
    render(
      <Popover open anchor={makeAnchor()} width={280} label="Выбор доски" onClose={onClose}>
        <input
          aria-label="Поиск"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
            }
          }}
        />
      </Popover>,
    );

    fireEvent.keyDown(screen.getByLabelText('Поиск'), { key: 'Escape' });

    expect(onClose).not.toHaveBeenCalled();
  });

  // Фокус упал в `body` (нажатие на перехватчик без click, Tab из панели) —
  // Esc всё равно закрывает поповер.
  it('asks to close on Escape that comes from outside the panel', () => {
    const { onClose } = renderPopover(makeAnchor());

    const notPrevented = fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledWith('escape');
    expect(notPrevented).toBe(false);
  });

  // Открытый список `Select` ловит Esc на документе в захвате и открывается
  // ПОЗЖЕ поповера: его нажатие — его, и весь поповер закрываться не должен.
  it('leaves Escape to a document capture listener that took it', () => {
    const { onClose } = renderPopover(makeAnchor());
    const takeEscape = (event: KeyboardEvent): void => event.preventDefault();
    document.addEventListener('keydown', takeEscape, true);
    try {
      fireEvent.keyDown(document.body, { key: 'Escape' });

      expect(onClose).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener('keydown', takeEscape, true);
    }
  });

  // Гард навигации поверх: Esc его. Перехвати его поповер — платформа не
  // отменила бы модалку с первого нажатия. jsdom `:modal` не знает.
  it('leaves Escape to a modal dialog opened over it', () => {
    const { onClose } = renderPopover(makeAnchor());
    const guard = document.createElement('dialog');
    document.body.append(guard);
    const query = document.querySelectorAll.bind(document);
    const modals = vi
      .spyOn(document, 'querySelectorAll')
      .mockImplementation(((selector: string) =>
        selector === 'dialog:modal'
          ? [guard]
          : query(selector)) as typeof document.querySelectorAll);
    try {
      const notPrevented = fireEvent.keyDown(guard, { key: 'Escape' });

      expect(onClose).not.toHaveBeenCalled();
      expect(notPrevented).toBe(true);
    } finally {
      modals.mockRestore();
    }
  });

  // Фокус ушёл из панели в `body`, а под поповером шторка: первый Esc всё равно
  // поповера — его слушатель стоит раньше документного слушателя шторки.
  it('takes an Escape from outside the panel before the Drawer does', async () => {
    const user = userEvent.setup();
    const onDrawerClose = vi.fn();
    const onPopoverClose = vi.fn();
    render(<InDrawer onDrawerClose={onDrawerClose} onPopoverClose={onPopoverClose} />);
    await user.click(screen.getByRole('button', { name: 'Доска' }));
    (document.activeElement as HTMLElement).blur();

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(onPopoverClose).toHaveBeenCalledWith('escape');
    expect(onDrawerClose).not.toHaveBeenCalled();
  });

  it('stops listening for Escape once closed', () => {
    const { onClose, rerenderOpen } = renderPopover(makeAnchor());

    rerenderOpen(false);
    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(onClose).not.toHaveBeenCalled();
  });

  // После закрытия ресайз ничего не пересчитывает: слушатель снят с панелью.
  it('drops its resize listener once closed', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    try {
      const { rerenderOpen } = renderPopover(makeAnchor());
      rerenderOpen(false);

      const resizeListeners = (spy: typeof add | typeof remove): unknown[] =>
        spy.mock.calls.filter((call) => call[0] === 'resize').map((call) => call[1]);
      expect(resizeListeners(add)).toHaveLength(1);
      expect(resizeListeners(remove)).toEqual(resizeListeners(add));
    } finally {
      add.mockRestore();
      remove.mockRestore();
    }
  });

  // Смена якоря у открытого поповера — перезамер, а не новое открытие: фокус,
  // уже переведённый внутрь панели, остаётся на месте.
  it('keeps the focus inside the panel when the anchor changes', () => {
    const first = makeAnchor();
    const second = makeAnchor();
    second.getBoundingClientRect = () =>
      ({ top: 200, bottom: 240, left: 320, right: 440, width: 120, height: 40 }) as DOMRect;
    const ui = (anchor: HTMLElement): ReactNode => (
      <Popover open anchor={anchor} width={280} label="Выбор доски" onClose={vi.fn()}>
        <button type="button">Бэклог</button>
      </Popover>
    );
    const { rerender } = render(ui(first));
    screen.getByRole('button', { name: 'Бэклог' }).focus();

    rerender(ui(second));

    expect(screen.getByRole('dialog').style.top).toBe('246px');
    expect(screen.getByRole('button', { name: 'Бэклог' })).toHaveFocus();
  });
});
