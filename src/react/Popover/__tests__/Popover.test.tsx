import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { popoverClassNames } from '../../../core';
import { Drawer } from '../../Drawer';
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

  // Слушатель шторки висит на документе раньше; поповер ловит Esc в захвате,
  // и первое нажатие уносит только его. Второе — шторку.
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
});
