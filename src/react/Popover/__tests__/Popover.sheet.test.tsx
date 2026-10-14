import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  actionSheetClassNames,
  popoverClassNames,
  SHEET_MEDIA_QUERY,
  selectClassNames,
  sheetClassNames,
} from '../../../core';
import { Select } from '../../Select';
import type { PopoverProps } from '../model/types';
import { Popover } from '../Popover';

/**
 * Лист поповера на узком экране (ADR-058). Заглушка `matchMedia` из
 * `test/setup.ts` отвечает «широко» на любой запрос, поэтому вид здесь задан
 * явно — `presentation="sheet"`; ширину окна подменяют только тесты `auto`.
 */

/** Якорь с настоящим прямоугольником: jsdom раскладки не считает, все нули. */
const makeAnchor = (): HTMLButtonElement => {
  const anchor = document.createElement('button');
  anchor.type = 'button';
  anchor.textContent = 'Доска';
  anchor.getBoundingClientRect = () =>
    ({ top: 100, bottom: 140, left: 300, right: 420, width: 120, height: 40 }) as DOMRect;
  document.body.append(anchor);
  return anchor;
};

const layerOf = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`.${popoverClassNames.layer}`);

const backdropOf = (): HTMLElement =>
  layerOf()?.querySelector<HTMLElement>(`.${sheetClassNames.backdrop}`) as HTMLElement;

const renderSheet = (
  anchor: HTMLElement | null,
  {
    open = true,
    presentation = 'sheet',
    sheetTitle,
    children = <button type="button">Бэклог</button>,
  }: {
    open?: boolean;
    presentation?: PopoverProps['presentation'];
    sheetTitle?: PopoverProps['sheetTitle'];
    children?: ReactNode;
  } = {},
) => {
  const onClose = vi.fn();
  const ui = (nextOpen: boolean): ReactNode => (
    <Popover
      open={nextOpen}
      anchor={anchor}
      width={280}
      label="Выбор доски"
      presentation={presentation}
      sheetTitle={sheetTitle}
      onClose={onClose}
    >
      {children}
    </Popover>
  );
  const view = render(ui(open));
  return { ...view, onClose, rerenderOpen: (next: boolean) => view.rerender(ui(next)) };
};

/** `max-width: 767px` с подпиской: ширину окна можно перевести через 768 на ходу. */
const installSheetMedia = (initial: boolean): { set: (matches: boolean) => void } => {
  let current = initial;
  const listeners = new Set<() => void>();
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        get matches() {
          return query === SHEET_MEDIA_QUERY && current;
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
 * Подмена `visualViewport`: jsdom его не реализует, а лист держится над
 * экранной клавиатурой именно по нему (внутри бывает строка поиска).
 */
class FakeVisualViewport extends EventTarget {
  offsetTop = 0;

  constructor(public height: number) {
    super();
  }

  resizeTo(height: number): void {
    this.height = height;
    act(() => {
      this.dispatchEvent(new Event('resize'));
    });
  }
}

/**
 * `ResizeObserver` и кадры под рукой теста: jsdom наблюдателя не реализует, а
 * удержание высоты листа (`holdSheetHeight`) пишет в следующем кадре. `resize`
 * сообщает рамочную высоту узла и прогоняет кадр — как браузер после раскладки.
 * Снимается `vi.unstubAllGlobals()`.
 */
const installSheetResize = () => {
  const observed = new Map<Element, ResizeObserverCallback>();
  const frames = new Map<number, FrameRequestCallback>();
  let lastFrame = 0;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(readonly callback: ResizeObserverCallback) {}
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
    },
  );
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    lastFrame += 1;
    frames.set(lastFrame, callback);
    return lastFrame;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id);
  });
  return {
    observes: (target: Element | null): boolean => target !== null && observed.has(target),
    resize: (target: Element, height: number): void => {
      const entry = { target, borderBoxSize: [{ blockSize: height, inlineSize: 375 }] };
      observed.get(target)?.([entry as unknown as ResizeObserverEntry], {} as ResizeObserver);
      for (const [id, frame] of frames) {
        frames.delete(id);
        frame(0);
      }
    },
  };
};

/** Поповер со строкой поиска и двумя пунктами; фокус при открытии — в поиск. */
const WithSearch = ({ presentation }: { presentation: PopoverProps['presentation'] }) => {
  const anchorRef = useRef<HTMLElement | null>(null);
  anchorRef.current ??= makeAnchor();
  const searchRef = useRef<HTMLInputElement>(null);
  return (
    <Popover
      open
      anchor={anchorRef.current}
      width={280}
      label="Исполнитель"
      presentation={presentation}
      initialFocus={searchRef}
      onClose={vi.fn()}
    >
      <input ref={searchRef} aria-label="Поиск участника" />
      <button type="button">Аня</button>
      <button type="button">Борис</button>
    </Popover>
  );
};

describe('Popover sheet (react)', () => {
  afterEach(() => {
    // Сначала размонтировать: портал React снимает свой узел из `body` сам и
    // упал бы, найди он `body` уже вычищенным. Потом — якоря, добавленные руками.
    cleanup();
    document.body.innerHTML = '';
    Reflect.deleteProperty(window, 'visualViewport');
  });

  // Слой остаётся перехватчиком поповера, но несёт общий слой листа; поверхность —
  // лист во всю ширину вместо панели у якоря.
  it('turns the layer and the panel into a sheet over a backdrop', () => {
    renderSheet(makeAnchor());

    const layer = layerOf();
    expect(layer).toHaveClass(
      popoverClassNames.layer,
      sheetClassNames.layer,
      popoverClassNames.layerSheet,
    );
    expect(layer?.parentElement).toBe(document.body);
    expect(layer?.firstElementChild).toBe(backdropOf());
    expect(backdropOf()).toHaveAttribute('aria-hidden', 'true');

    const panel = screen.getByRole('dialog', { name: 'Выбор доски' });
    expect(panel).toHaveClass(
      sheetClassNames.surface,
      sheetClassNames.surfacePinned,
      popoverClassNames.sheet,
    );
    expect(panel).not.toHaveClass(popoverClassNames.panel);
    expect(panel).toHaveAttribute('aria-modal', 'true');
  });

  // Якорь остался под затемнением: без заголовка не видно, что выбирают. Имя
  // диалога — та же подпись, поэтому скринридеру заголовок не дублируется.
  it('titles the sheet with the label and hides the title from screen readers', () => {
    renderSheet(makeAnchor());

    const title = screen
      .getByRole('dialog')
      .querySelector<HTMLElement>(`.${actionSheetClassNames.title}`);
    expect(title).toHaveTextContent('Выбор доски');
    expect(title).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Выбор доски');
  });

  // Лист «Страницы» вики открывается шапкой пространства (WK-03.5): видимого
  // заголовка нет, имя диалога остаётся (AMBT-131).
  it('drops the visible title on sheetTitle={false} and keeps the dialog name', () => {
    renderSheet(makeAnchor(), { sheetTitle: false });

    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelector(`.${actionSheetClassNames.title}`)).toBeNull();
    expect(dialog).toHaveAccessibleName('Выбор доски');
    expect(Array.from(dialog.children).map((node) => node.className)).toEqual([
      `${actionSheetClassNames.grabber} ${sheetClassNames.grabber}`,
      sheetClassNames.exit,
      sheetClassNames.content,
    ]);
  });

  it('shows its own sheetTitle while the dialog keeps the label as its name', () => {
    renderSheet(makeAnchor(), { sheetTitle: 'Доски · Разработка' });

    const dialog = screen.getByRole('dialog');
    const title = dialog.querySelector<HTMLElement>(`.${actionSheetClassNames.title}`);
    expect(title).toHaveTextContent('Доски · Разработка');
    expect(title).toHaveAttribute('aria-hidden', 'true');
    expect(dialog).toHaveAccessibleName('Выбор доски');
  });

  // L3-24g: ручка — кнопка положения с подписью действия, а не рисунок.
  it('turns the handle into a button that names what it does', () => {
    renderSheet(makeAnchor());

    const handle = screen
      .getByRole('dialog')
      .querySelector<HTMLElement>(`.${actionSheetClassNames.grabber}`);
    expect(handle).toBe(screen.getByRole('button', { name: 'Expand' }));
    expect(handle).toHaveAttribute('aria-expanded', 'false');
  });

  it('puts the content into the column of the sheet', () => {
    renderSheet(makeAnchor());

    expect(
      screen.getByRole('button', { name: 'Бэклог' }).closest(`.${sheetClassNames.content}`),
    ).not.toBeNull();
  });

  // Лист прижат к низу экрана: ни координат, ни ширины, ни замера якоря.
  it('neither measures the anchor nor places the sheet', () => {
    const anchor = makeAnchor();
    const measure = vi.spyOn(anchor, 'getBoundingClientRect');
    renderSheet(anchor);

    fireEvent(window, new Event('resize'));

    expect(screen.getByRole('dialog')).not.toHaveAttribute('style');
    expect(measure).not.toHaveBeenCalled();
  });

  // Нажатие на затемнение — то же «мимо панели», что на слой: отменено (фокус
  // не падает в `body`), закрывает `click`.
  it('asks to close on a click that starts and ends on the backdrop', () => {
    const { onClose } = renderSheet(makeAnchor());

    expect(fireEvent.mouseDown(backdropOf())).toBe(false);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(backdropOf());

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('outside');
  });

  it('asks to close on a real tap on the backdrop', async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet(makeAnchor());

    await user.click(backdropOf());

    expect(onClose).toHaveBeenCalledWith('outside');
    expect(screen.getByRole('dialog')).toHaveFocus();
  });

  // Шапка листа — часть панели: нажатие на ручку или заголовок не «мимо».
  it('keeps a press on the sheet header inside', () => {
    const { onClose } = renderSheet(makeAnchor());
    const title = screen
      .getByRole('dialog')
      .querySelector(`.${actionSheetClassNames.title}`) as HTMLElement;

    fireEvent.mouseDown(title);
    fireEvent.click(title);

    expect(onClose).not.toHaveBeenCalled();
  });

  // Портал всплывает по дереву React, а не по DOM: нажатие на затемнение
  // проглатывается так же, как на перехватчик, — иначе оно доходило бы до
  // строки задачи или карточки, в которых стоит якорь.
  it.each([
    ['pointerDown', 'pointerdown'],
    ['mouseDown', 'mousedown'],
    ['click', 'click'],
  ] as const)('keeps %s on the backdrop from its ancestors and the document', (fire, type) => {
    const onAncestor = vi.fn();
    const onDocument = vi.fn();
    document.addEventListener(type, onDocument);
    try {
      render(
        // biome-ignore lint/a11y/noStaticElementInteractions: зонд-предок, ловит всплытие по дереву React
        // biome-ignore lint/a11y/useKeyWithClickEvents: зонд-предок, клавиатура ему не нужна
        <div onPointerDown={onAncestor} onMouseDown={onAncestor} onClick={onAncestor}>
          <Popover
            open
            anchor={makeAnchor()}
            width={280}
            label="Выбор доски"
            presentation="sheet"
            onClose={vi.fn()}
          >
            <button type="button">Бэклог</button>
          </Popover>
        </div>,
      );

      fireEvent[fire](backdropOf());

      expect(onAncestor).not.toHaveBeenCalled();
      expect(onDocument).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener(type, onDocument);
    }
  });

  it('asks to close on Escape and marks the key handled', () => {
    const { onClose } = renderSheet(makeAnchor());

    const notPrevented = fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(onClose).toHaveBeenCalledWith('escape');
    expect(notPrevented).toBe(false);
  });

  it('moves the focus onto the sheet by default', () => {
    renderSheet(makeAnchor());

    expect(screen.getByRole('dialog')).toHaveFocus();
  });

  it('moves the focus to initialFocus when given', () => {
    render(<WithSearch presentation="sheet" />);

    expect(screen.getByLabelText('Поиск участника')).toHaveFocus();
  });

  // Модальность та же, что у панели: круг Tab замыкается и в листе.
  // Круг Tab в листе начинается с подписанного выхода (K-09): он стоит после
  // заголовка, перед содержимым.
  it('keeps Tab and Shift+Tab inside the sheet', async () => {
    const user = userEvent.setup();
    render(<WithSearch presentation="sheet" />);
    // Ручка положения (L3-24g) — первая в обходе, за ней выход (K-09).
    const handle = screen.getByRole('button', { name: 'Expand' });
    const exit = screen.getByRole('button', { name: 'Close' });
    const search = screen.getByLabelText('Поиск участника');
    const last = screen.getByRole('button', { name: 'Борис' });

    last.focus();
    await user.tab();
    expect(handle).toHaveFocus();
    await user.tab();
    expect(exit).toHaveFocus();
    await user.tab();
    expect(search).toHaveFocus();

    await user.tab({ shift: true });
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(last).toHaveFocus();
  });

  it('returns the focus to the anchor on close', () => {
    const anchor = makeAnchor();
    anchor.focus();
    const { rerenderOpen } = renderSheet(anchor);
    expect(screen.getByRole('dialog')).toHaveFocus();

    rerenderOpen(false);

    expect(layerOf()).toBeNull();
    expect(anchor).toHaveFocus();
  });

  // Клавиатура iOS ужимает только visual viewport: лист со строкой поиска,
  // прижатый к низу слоя, ушёл бы под неё целиком.
  it('lifts the sheet above the on-screen keyboard', () => {
    const viewport = new FakeVisualViewport(window.innerHeight - 300);
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    renderSheet(makeAnchor());
    const layer = layerOf() as HTMLElement;

    expect(layer.style.paddingBottom).toBe('300px');

    viewport.resizeTo(window.innerHeight - 120);
    expect(layer.style.paddingBottom).toBe('120px');

    viewport.resizeTo(window.innerHeight);
    expect(layer.style.paddingBottom).toBe('');
  });

  // Панели подъём не нужен: она стоит у якоря, а не у низа экрана.
  it('leaves the panel layer alone when the keyboard is up', () => {
    const viewport = new FakeVisualViewport(window.innerHeight - 300);
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    renderSheet(makeAnchor(), { presentation: 'panel' });

    expect(layerOf()?.style.paddingBottom).toBe('');
  });

  // Встроенный список листом сам не становится: лист ему даёт поповер, а
  // оформление пункта листа он берёт от колонки листа (`.ambt-sheet__content`).
  it('holds an embedded select in its column, without a sheet of its own', () => {
    renderSheet(makeAnchor(), {
      children: (
        <Select
          embedded
          aria-label="Доска"
          presentation="sheet"
          options={[
            { value: 'dev', label: 'Разработка' },
            { value: 'ops', label: 'Операции' },
          ]}
        />
      ),
    });

    expect(document.querySelector(`.${selectClassNames.sheet}`)).toBeNull();
    expect(
      screen
        .getByRole('listbox')
        .closest(`.${sheetClassNames.content}`)
        ?.closest('[role="dialog"]'),
    ).toBe(screen.getByRole('dialog'));
  });
});

describe('Popover sheet presentation (react)', () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
  });

  // По умолчанию вид решает ширина окна: `max-width: 767px` (прототип :1911).
  // `auto` — умолчание: потребитель, не знающий про лист, получает его сам.
  it('turns into a sheet on a narrow window by itself', () => {
    installSheetMedia(true);
    render(
      <Popover open anchor={makeAnchor()} width={280} label="Выбор доски" onClose={vi.fn()}>
        <button type="button">Бэклог</button>
      </Popover>,
    );

    expect(layerOf()).toHaveClass(sheetClassNames.layer);
    expect(screen.getByRole('dialog')).toHaveClass(popoverClassNames.sheet);
  });

  it('keeps the panel on a wide window by itself', () => {
    installSheetMedia(false);
    renderSheet(makeAnchor(), { presentation: 'auto' });

    expect(layerOf()).not.toHaveClass(sheetClassNames.layer);
    expect(screen.getByRole('dialog')).toHaveClass(popoverClassNames.panel);
  });

  it('lets an explicit panel win over a narrow window', () => {
    installSheetMedia(true);
    renderSheet(makeAnchor(), { presentation: 'panel' });

    expect(screen.getByRole('dialog')).toHaveClass(popoverClassNames.panel);
  });

  // Переход через 768 открытый поповер не закрывает, а содержимое не трогает:
  // обёртка у него та же в обоих видах, и фокус остаётся в строке поиска.
  it('keeps the focus in the search as the window crosses 768 while open', () => {
    const media = installSheetMedia(false);
    render(<WithSearch presentation="auto" />);
    expect(screen.getByLabelText('Поиск участника')).toHaveFocus();

    media.set(true);

    expect(screen.getByRole('dialog')).toHaveClass(popoverClassNames.sheet);
    expect(screen.getByLabelText('Поиск участника')).toHaveFocus();

    media.set(false);

    expect(screen.getByRole('dialog')).toHaveClass(popoverClassNames.panel);
    expect(screen.getByLabelText('Поиск участника')).toHaveFocus();
  });
});

/**
 * Смена вида у открытого поповера содержимое не пересоздаёт. Ручка и заголовок
 * листа встают перед ним условными соседями, а обёртка содержимого стоит на
 * том же месте дерева в обоих видах — меняется только её класс (в панели —
 * узел без коробки, в листе — колонка листа). Иначе поворот телефона сбрасывал
 * бы набранный поиск, фокус и пролистанный месяц: состояние живёт в самом
 * содержимом, у встроенного `Select` — неуправляемая строка поиска.
 */
describe('Popover content across the views (react)', () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
  });

  const boards = [
    { value: 'dev', label: 'Разработка' },
    { value: 'ops', label: 'Операции' },
  ];

  /** Поповер выбора доски со встроенным неуправляемым списком. */
  const BoardPicker = ({ presentation }: { presentation: PopoverProps['presentation'] }) => {
    const anchorRef = useRef<HTMLElement | null>(null);
    anchorRef.current ??= makeAnchor();
    return (
      <Popover
        open
        anchor={anchorRef.current}
        width={280}
        label="Выбор доски"
        presentation={presentation}
        onClose={vi.fn()}
      >
        <Select embedded aria-label="Доска" options={boards} />
      </Popover>
    );
  };

  /** Набрать строку во встроенном списке; вернуть узел строки. */
  const typeQuery = async (): Promise<HTMLInputElement> => {
    const user = userEvent.setup();
    const search = screen.getByRole('combobox', { name: 'Доска' }) as HTMLInputElement;
    await user.click(search);
    await user.keyboard('Опер');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    return search;
  };

  /** Тот же узел строки — с набранным, с фокусом и с той же выдачей. */
  const expectSameSearch = (search: HTMLInputElement): void => {
    expect(screen.getByRole('combobox', { name: 'Доска' })).toBe(search);
    expect(search).toHaveValue('Опер');
    expect(search).toHaveFocus();
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option', { name: 'Операции' })).toBeInTheDocument();
  };

  // Раскладка панели: у листа ручка и заголовок перед обёрткой, у панели —
  // одна обёртка. Корень `ActionSheet` — сама панель листа.
  it('keeps one content wrapper in place and swaps only its class', () => {
    const { rerender } = render(<BoardPicker presentation="panel" />);
    const dialog = screen.getByRole('dialog');
    const body = dialog.lastElementChild as HTMLElement;
    expect(Array.from(dialog.children)).toEqual([body]);
    expect(body).toHaveClass(popoverClassNames.body);
    expect(dialog).not.toHaveClass(actionSheetClassNames.root);

    rerender(<BoardPicker presentation="sheet" />);

    expect(screen.getByRole('dialog')).toBe(dialog);
    expect(dialog).toHaveClass(actionSheetClassNames.root);
    expect(Array.from(dialog.children).map((node) => node.className)).toEqual([
      `${actionSheetClassNames.grabber} ${sheetClassNames.grabber}`,
      actionSheetClassNames.title,
      sheetClassNames.exit,
      sheetClassNames.content,
    ]);
    expect(dialog.lastElementChild).toBe(body);
    expect(body).not.toHaveClass(popoverClassNames.body);
    expect(screen.getByRole('listbox').parentElement?.parentElement).toBe(body);
  });

  it('keeps the typed query and the focus when the presentation flips', async () => {
    const { rerender } = render(<BoardPicker presentation="panel" />);
    const search = await typeQuery();

    rerender(<BoardPicker presentation="sheet" />);

    expect(screen.getByRole('dialog')).toHaveClass(popoverClassNames.sheet);
    expectSameSearch(search);

    rerender(<BoardPicker presentation="panel" />);

    expect(screen.getByRole('dialog')).toHaveClass(popoverClassNames.panel);
    expectSameSearch(search);
  });

  it('keeps the typed query and the focus as the window crosses 768', async () => {
    const media = installSheetMedia(false);
    render(<BoardPicker presentation="auto" />);
    const search = await typeQuery();

    media.set(true);

    expect(screen.getByRole('dialog')).toHaveClass(popoverClassNames.sheet);
    expectSameSearch(search);

    media.set(false);

    expect(screen.getByRole('dialog')).toHaveClass(popoverClassNames.panel);
    expectSameSearch(search);
  });
});

/**
 * Открытый лист не сжимается (ADR-058, «Риски», п. 2; K-09). Плашки карточки
 * задачи — поповер со встроенным поисковым списком: лист прижат к низу и
 * высотой по содержимому, и пока сужается выдача, его верх со строкой поиска
 * ехал бы вниз. Раскладку jsdom не считает — высоту поверхности сообщает
 * подменённый наблюдатель, удержание видно по инлайн-`min-height`.
 */
describe('Popover sheet keeps its height (react)', () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  const boards = [
    { value: 'dev', label: 'Разработка' },
    { value: 'ops', label: 'Операции' },
    { value: 'qa', label: 'Тестирование' },
  ];

  const boardPicker = <Select embedded aria-label="Доска" options={boards} />;

  /**
   * Как плашки карточки задачи в трекере: строкой поиска управляет родитель
   * поповера и фильтрует выдачу сам. Каждый символ перерисовывает `Popover` с
   * новыми `children` и новой стрелкой `onClose` — удержание не должно
   * сниматься и на этом. `onRender` считает перерисовки родителя.
   */
  const ControlledBoardPicker = ({
    anchor,
    onRender,
  }: {
    anchor: HTMLElement;
    onRender: () => void;
  }) => {
    const [query, setQuery] = useState('');
    onRender();
    return (
      <Popover
        open
        anchor={anchor}
        width={280}
        label="Выбор доски"
        presentation="sheet"
        onClose={() => setQuery('')}
      >
        <Select
          embedded
          aria-label="Доска"
          options={boards.filter((board) => board.label.startsWith(query))}
          searchValue={query}
          onSearchChange={setQuery}
          filterOptions={false}
        />
      </Popover>
    );
  };

  // «Доска»: 347 → 179 px. Поверхность листа поповера — сама панель; пустая
  // выдача остаётся в листе прежней высоты.
  it('keeps the height it reached while the query narrows the list inside', async () => {
    const user = userEvent.setup();
    const sheet = installSheetResize();
    renderSheet(makeAnchor(), { children: boardPicker });
    const dialog = screen.getByRole('dialog');

    sheet.resize(dialog, 347);
    expect(dialog.style.minHeight).toBe('min(347px, 50%)');

    await user.click(screen.getByRole('combobox', { name: 'Доска' }));
    await user.keyboard('Опер');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    sheet.resize(dialog, 179);
    expect(dialog.style.minHeight).toBe('min(347px, 50%)');

    await user.keyboard('x');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    sheet.resize(dialog, 120);
    expect(dialog.style.minHeight).toBe('min(347px, 50%)');
  });

  // Поиском управляет родитель поповера: новые `children` и `onClose` на
  // каждом символе удержание не снимают.
  it('keeps the height while the parent re-renders it on every typed character', async () => {
    const user = userEvent.setup();
    const sheet = installSheetResize();
    const onRender = vi.fn();
    render(<ControlledBoardPicker anchor={makeAnchor()} onRender={onRender} />);
    const dialog = screen.getByRole('dialog');

    sheet.resize(dialog, 347);
    expect(dialog.style.minHeight).toBe('min(347px, 50%)');
    const rendersBefore = onRender.mock.calls.length;

    await user.click(screen.getByRole('combobox', { name: 'Доска' }));
    await user.keyboard('Опер');
    expect(onRender.mock.calls.length).toBeGreaterThanOrEqual(rendersBefore + 4);
    expect(screen.getAllByRole('option')).toHaveLength(1);
    sheet.resize(dialog, 179);
    expect(dialog.style.minHeight).toBe('min(347px, 50%)');
    expect(sheet.observes(dialog)).toBe(true);
  });

  // Закрытие снимает удержание, и следующее открытие снова по содержимому.
  it('drops the hold on close and starts afresh on the next open', () => {
    const sheet = installSheetResize();
    const { rerenderOpen } = renderSheet(makeAnchor(), { children: boardPicker });
    const dialog = screen.getByRole('dialog');
    sheet.resize(dialog, 347);

    rerenderOpen(false);

    expect(layerOf()).toBeNull();
    expect(dialog.style.minHeight).toBe('');
    expect(sheet.observes(dialog)).toBe(false);

    rerenderOpen(true);
    const next = screen.getByRole('dialog');
    expect(next.style.minHeight).toBe('');
    sheet.resize(next, 179);
    expect(next.style.minHeight).toBe('min(179px, 50%)');
  });

  // Панель от 768 стоит у якоря, и её высоту держит план, а не удержание листа.
  it('leaves the panel alone', () => {
    const sheet = installSheetResize();
    renderSheet(makeAnchor(), { presentation: 'panel', children: boardPicker });

    const dialog = screen.getByRole('dialog');
    expect(sheet.observes(dialog)).toBe(false);
    expect(dialog.style.minHeight).toBe('');
  });

  // Панель и лист поповера — один узел: удержание листа, оставшись на нём,
  // растянуло бы панель у якоря. Возврат к листу начинает удержание заново.
  it('drops the hold from the panel as the window crosses 768 while open', () => {
    const media = installSheetMedia(true);
    const sheet = installSheetResize();
    renderSheet(makeAnchor(), { presentation: 'auto', children: boardPicker });
    const dialog = screen.getByRole('dialog');
    sheet.resize(dialog, 347);

    media.set(false);

    expect(screen.getByRole('dialog')).toBe(dialog);
    expect(dialog).toHaveClass(popoverClassNames.panel);
    expect(dialog.style.minHeight).toBe('');
    expect(sheet.observes(dialog)).toBe(false);

    media.set(true);

    expect(dialog).toHaveClass(popoverClassNames.sheet);
    expect(dialog.style.minHeight).toBe('');
    expect(sheet.observes(dialog)).toBe(true);
  });
});

/**
 * Протяжка указателем. jsdom не знает `PointerEvent` — мышиное событие с
 * `pointerId`, как в тестах ядра. Время между шагами — под рукой теста: палец
 * постоял перед отпусканием, броска нет.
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

describe('Popover sheet detents and swipe (react)', () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  // L3-24g: нажатие на ручку раскрывает лист до потолка и сворачивает обратно.
  it('toggles the detent on a press on the handle', async () => {
    const user = userEvent.setup();
    renderSheet(makeAnchor());
    const dialog = screen.getByRole('dialog');
    const handle = screen.getByRole('button', { name: 'Expand' });
    expect(dialog).toHaveClass(sheetClassNames.surfaceCollapsed);

    await user.click(handle);

    expect(handle).toHaveAttribute('aria-expanded', 'true');
    expect(handle).toHaveAccessibleName('Collapse');
    expect(dialog).toHaveClass(sheetClassNames.surfaceExpanded);
    expect(dialog).not.toHaveClass(sheetClassNames.surfaceCollapsed);

    await user.click(handle);

    expect(handle).toHaveAttribute('aria-expanded', 'false');
    expect(dialog).toHaveClass(sheetClassNames.surfaceCollapsed);
  });

  // Подписи ручки — из i18n потребителя.
  it('names the handle with the labels of the consumer', async () => {
    const user = userEvent.setup();
    render(
      <Popover
        open
        anchor={makeAnchor()}
        width={280}
        label="Выбор доски"
        presentation="sheet"
        expandLabel="Развернуть"
        collapseLabel="Свернуть"
        onClose={() => undefined}
      >
        <button type="button">Бэклог</button>
      </Popover>,
    );

    await user.click(screen.getByRole('button', { name: 'Развернуть' }));

    expect(screen.getByRole('button', { name: 'Свернуть' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  // L3-15: смахнутый вниз лист просит закрыться, как щелчок мимо.
  it('asks to close as outside once swiped down by the handle', () => {
    const { onClose } = renderSheet(makeAnchor());

    swipe(screen.getByRole('button', { name: 'Expand' }), 100, 260);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('outside');
  });

  // Короткая протяжка лист не закрывает и положение не меняет.
  it('keeps the sheet on a short drag', () => {
    const { onClose } = renderSheet(makeAnchor());

    swipe(screen.getByRole('button', { name: 'Expand' }), 100, 140);

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toHaveClass(sheetClassNames.surfaceCollapsed);
  });

  // Каждое открытие — со свёрнутого листа.
  it('opens collapsed again after a close', async () => {
    const user = userEvent.setup();
    const { rerenderOpen } = renderSheet(makeAnchor());
    await user.click(screen.getByRole('button', { name: 'Expand' }));

    rerenderOpen(false);
    rerenderOpen(true);

    expect(screen.getByRole('dialog')).toHaveClass(sheetClassNames.surfaceCollapsed);
    expect(screen.getByRole('button', { name: 'Expand' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  // Панели положения ни к чему: классов листа и ручки на ней нет.
  it('drops the detent with the sheet', async () => {
    const user = userEvent.setup();
    const media = installSheetMedia(true);
    renderSheet(makeAnchor(), { presentation: 'auto' });
    await user.click(screen.getByRole('button', { name: 'Expand' }));

    media.set(false);

    const dialog = screen.getByRole('dialog');
    expect(dialog).not.toHaveClass(sheetClassNames.surfaceExpanded);
    expect(screen.queryByRole('button', { name: /Expand|Collapse/ })).toBeNull();
    expect(dialog.style.height).toBe('');
  });
});
