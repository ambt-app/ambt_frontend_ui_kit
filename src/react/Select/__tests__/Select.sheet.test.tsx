import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  actionSheetClassNames,
  SHEET_MEDIA_QUERY,
  selectClassNames,
  sheetClassNames,
} from '../../../core';
import { Select } from '../Select';

/**
 * Лист снизу на узком экране (ADR-058). Заглушка `matchMedia` из `test/setup.ts`
 * отвечает «широко» на любой запрос, поэтому вид здесь задан явно —
 * `presentation="sheet"`; ширину окна подменяют только тесты `auto`.
 */

const options = [
  { value: '1', label: 'Option 1' },
  { value: '2', label: 'Option 2' },
  { value: '3', label: 'Option 3' },
];

const layerOf = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`.${selectClassNames.sheet}`);

/** Узел слоя по классу — прямой потомок: затемнение и поверхность лежат рядом. */
const childOf = (layer: HTMLElement | null, className: string): HTMLElement | null =>
  (Array.from(layer?.children ?? []).find((node) => node.classList.contains(className)) as
    | HTMLElement
    | undefined) ?? null;

const backdropOf = (): HTMLElement => childOf(layerOf(), sheetClassNames.backdrop) as HTMLElement;

/** Часть листа по классу: ручка, заголовок, корень `ActionSheet`. */
const sheetPartOf = (className: string): HTMLElement =>
  layerOf()?.querySelector<HTMLElement>(`.${className}`) as HTMLElement;

/** Поле — по `id`: в листе поисковых вариантов combobox два, поле и строка поиска. */
const fieldOf = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;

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
 * Подмена `visualViewport`: jsdom его не реализует, а лист со строкой поиска
 * держится над экранной клавиатурой именно по нему.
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

const installVisualViewport = (height: number): FakeVisualViewport => {
  const viewport = new FakeVisualViewport(height);
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
  return viewport;
};

/** Прямоугольник для подмены геометрии: jsdom её не считает. */
const rect = (top: number, height: number) =>
  ({
    left: 0,
    top,
    width: 200,
    height,
    x: 0,
    y: top,
    right: 200,
    bottom: top + height,
    toJSON: () => ({}),
  }) as DOMRect;

/** Геометрия прокручиваемого списка: пункты едут вверх вместе с прокруткой. */
const mockListGeometry = (list: HTMLElement, clientHeight: number, optionHeight: number) => {
  let scrollTop = 0;
  Object.defineProperty(list, 'scrollTop', {
    configurable: true,
    get: () => scrollTop,
    set: (next: number) => {
      scrollTop = next;
    },
  });
  Object.defineProperty(list, 'clientHeight', { configurable: true, get: () => clientHeight });
  list.getBoundingClientRect = () => rect(0, clientHeight);
  for (const [index, option] of Array.from(list.querySelectorAll('[role="option"]')).entries()) {
    option.getBoundingClientRect = () => rect(index * optionHeight - scrollTop, optionHeight);
  }
};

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

describe('Select sheet', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'visualViewport');
  });

  it('renders the list as a sheet in a portal: layer, backdrop and surface', async () => {
    const user = userEvent.setup();
    const { container } = render(<Select label="City" options={options} presentation="sheet" />);

    await user.click(screen.getByRole('combobox'));

    const layer = layerOf();
    expect(layer).toHaveClass(sheetClassNames.layer);
    expect(layer?.parentElement).toBe(document.body);
    expect(container.contains(layer)).toBe(false);
    // Затемнение — узел без роли: закрытие с клавиатуры — Esc, как у панели.
    expect(backdropOf()).toHaveAttribute('aria-hidden', 'true');
    const surface = childOf(layer, sheetClassNames.surface);
    expect(surface).toHaveClass(sheetClassNames.surfacePinned);
    // Лист открывается свёрнутым, ручка — кнопка положения (L3-24g).
    expect(surface).toHaveClass(sheetClassNames.surfaceCollapsed);
    expect(surface?.querySelector(`.${actionSheetClassNames.root}`)).not.toBeNull();
    const handle = surface?.querySelector(`.${actionSheetClassNames.grabber}`);
    expect(handle).toBe(screen.getByRole('button', { name: 'Expand' }));
    expect(handle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('listbox').closest(`.${sheetClassNames.content}`)).not.toBeNull();
    // Панели у поля нет вовсе: лист её заменяет, а не накрывает.
    expect(document.querySelector(`.${selectClassNames.dropdown}`)).toBeNull();
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
  });

  // Поле осталось под затемнением: без заголовка не видно, что выбирают.
  it('titles the sheet with the label and names the listbox by it', async () => {
    const user = userEvent.setup();
    render(<Select label="City" options={options} presentation="sheet" />);

    await user.click(screen.getByRole('combobox'));

    const title = layerOf()?.querySelector(`.${actionSheetClassNames.title}`);
    expect(title).toHaveTextContent('City');
    expect(screen.getByRole('listbox', { name: 'City' })).toHaveAttribute(
      'aria-labelledby',
      title?.id,
    );
  });

  it('titles the sheet with aria-label when there is no label', async () => {
    const user = userEvent.setup();
    render(<Select aria-label="Статус" options={options} presentation="sheet" />);

    await user.click(screen.getByRole('combobox', { name: 'Статус' }));

    expect(layerOf()?.querySelector(`.${actionSheetClassNames.title}`)).toHaveTextContent('Статус');
    expect(screen.getByRole('listbox', { name: 'Статус' })).toBeInTheDocument();
  });

  // Лист роли участника (WK-28.8, AMBT-160): глазу — «Роль · Т. Алиев» капсом,
  // диктору — имя списка «Роль: Т. Алиев». Заголовок список не подписывает.
  it('shows its own sheetTitle and keeps aria-label as the name of the list', async () => {
    const user = userEvent.setup();
    render(
      <Select
        aria-label="Роль: Т. Алиев"
        sheetTitle="Роль · Т. Алиев"
        options={options}
        presentation="sheet"
      />,
    );

    await user.click(screen.getByRole('combobox', { name: 'Роль: Т. Алиев' }));

    const title = layerOf()?.querySelector(`.${actionSheetClassNames.title}`);
    expect(title).toHaveTextContent('Роль · Т. Алиев');
    expect(title).toHaveAttribute('aria-hidden', 'true');
    expect(title).not.toHaveAttribute('id');
    const listbox = screen.getByRole('listbox', { name: 'Роль: Т. Алиев' });
    expect(listbox).not.toHaveAttribute('aria-labelledby');
  });

  it('drops the visible title on sheetTitle={false} and keeps the list named', async () => {
    const user = userEvent.setup();
    render(<Select label="City" sheetTitle={false} options={options} presentation="sheet" />);

    await user.click(screen.getByRole('combobox'));

    expect(layerOf()?.querySelector(`.${actionSheetClassNames.title}`)).toBeNull();
    expect(screen.getByRole('listbox', { name: 'City' })).not.toHaveAttribute('aria-labelledby');
  });

  it('draws no title and no dangling reference without a name', async () => {
    const user = userEvent.setup();
    render(<Select options={options} presentation="sheet" />);

    await user.click(screen.getByRole('combobox'));

    expect(layerOf()?.querySelector(`.${actionSheetClassNames.title}`)).toBeNull();
    expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-labelledby');
  });

  it('selects a single option and closes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select label="City" options={options} presentation="sheet" onChange={onChange} />);

    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Option 2' }));

    expect(onChange).toHaveBeenCalledWith('2');
    expect(layerOf()).toBeNull();
    expect(screen.getByRole('combobox')).toHaveTextContent('Option 2');
  });

  it('keeps a multi sheet open after a pick', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Select
        label="Tags"
        variant="multi"
        options={options}
        defaultValue={['1']}
        presentation="sheet"
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Option 2' }));

    expect(onChange).toHaveBeenCalledWith(['1', '2']);
    expect(layerOf()).not.toBeNull();
    expect(screen.getByRole('option', { name: 'Option 2' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  // Нажатие на затемнение отменено: фокус не уходит с поля на узел без роли, и
  // закрытие не роняет его в `body`. Закрывает `click`, а не нажатие.
  it('closes on a press on the backdrop and keeps the focus off it', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Select label="City" options={options} presentation="sheet" onOpenChange={onOpenChange} />,
    );
    await user.click(screen.getByRole('combobox'));

    expect(fireEvent.mouseDown(backdropOf())).toBe(false);
    expect(layerOf()).not.toBeNull();

    await user.click(backdropOf());

    expect(layerOf()).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('combobox')).toHaveFocus();
  });

  it('closes on Escape', async () => {
    const user = userEvent.setup();
    render(<Select label="City" options={options} presentation="sheet" />);
    await user.click(screen.getByRole('combobox'));

    await user.keyboard('{Escape}');

    expect(layerOf()).toBeNull();
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  });

  // Лист от поля не зависит: подъём экранной клавиатуры на iOS прокручивает
  // страницу, и лист с поиском закрылся бы тем же касанием, которым в поиск
  // поставили курсор. Панель посчитана по координатам поля и закрывается.
  it.each([
    ['sheet', true],
    ['panel', false],
  ] as const)('on page scroll, a %s stays open: %s', async (presentation, staysOpen) => {
    const user = userEvent.setup();
    render(<Select label="City" options={options} presentation={presentation} />);
    await user.click(screen.getByRole('combobox'));

    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });

    expect(screen.queryByRole('listbox') !== null).toBe(staysOpen);
  });

  it('keeps the keyboard on the field of a sheet without search', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select label="City" options={options} presentation="sheet" onChange={onChange} />);
    const field = screen.getByRole('combobox');
    field.focus();

    await user.keyboard('{ArrowDown}');
    expect(layerOf()).not.toBeNull();
    expect(field).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(field).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Option 2' }).id,
    );

    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('2');
    expect(layerOf()).toBeNull();
  });

  // Довод до видимой зоны не ждёт плана: координат у листа нет.
  it('scrolls the sheet list to the keyboard option', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 10 }, (_, index) => ({
      value: String(index + 1),
      label: `Option ${index + 1}`,
    }));
    render(<Select label="City" options={many} presentation="sheet" />);
    const field = screen.getByRole('combobox');
    field.focus();
    await user.keyboard('{ArrowDown}');
    mockListGeometry(screen.getByRole('listbox'), 100, 40);

    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');

    // Шестой пункт (40 × 5 = 200) целиком в зоне высотой 100: 200 + 40 − 100.
    expect(screen.getByRole('listbox').scrollTop).toBe(140);
  });

  // Лист открывается на телефоне, а тап отдаёт пункту и эмуляцию наведения
  // (`mouseover`): стань пункт под пальцем активным, его подложка --s2 осталась
  // бы после тапа — ровно та «залипшая» подсветка, от которой стили листа
  // отказываются (`.ambt-sheet__content .ambt-select__option:hover`). Активный
  // пункт в листе — только пункт клавиатуры, как фокус пункта листа меню.
  it('does not turn the option under the pointer into the keyboard one', async () => {
    const user = userEvent.setup();
    render(<Select label="Tags" variant="multi" options={options} presentation="sheet" />);
    await user.click(screen.getByRole('combobox'));
    const first = screen.getByRole('option', { name: 'Option 1' });
    const tapped = screen.getByRole('option', { name: 'Option 3' });
    expect(first).toHaveClass(selectClassNames.optionActive);

    fireEvent.mouseEnter(tapped);

    expect(tapped).not.toHaveClass(selectClassNames.optionActive);
    expect(first).toHaveClass(selectClassNames.optionActive);
  });

  // Без наведения (`hover: none`) рамки активного пункта в листе нет — пока
  // список не повели стрелками. `hover: none` говорит о пальце, а не о том, что
  // клавиатуры нет (планшет с клавиатурой): без модификатора Enter выбирал бы
  // пункт, которого не видно. Признак живёт до закрытия: следующее открытие
  // пальцем снова без рамки.
  it.each([
    [
      '{ArrowDown}',
      'Escape',
      async (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}'),
    ],
    [
      '{ArrowUp}',
      'Escape',
      async (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}'),
    ],
    [
      '{ArrowDown}',
      'a pick',
      async (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Enter}'),
    ],
    [
      '{ArrowDown}',
      'the backdrop',
      async (user: ReturnType<typeof userEvent.setup>) => user.click(backdropOf()),
    ],
  ])('marks the list led by %s and clears the mark on %s', async (key, _, close) => {
    const user = userEvent.setup();
    render(<Select label="City" options={options} presentation="sheet" />);
    const field = screen.getByRole('combobox');
    await user.click(field);
    expect(screen.getByRole('listbox')).not.toHaveClass(selectClassNames.listKeyboard);

    await user.keyboard(key);

    expect(screen.getByRole('listbox')).toHaveClass(
      selectClassNames.list,
      selectClassNames.listKeyboard,
    );

    await close(user);
    expect(layerOf()).toBeNull();
    await user.click(field);

    expect(screen.getByRole('listbox')).not.toHaveClass(selectClassNames.listKeyboard);
  });
});

/**
 * Признак клавиатуры ставит не только стрелка в открытом списке (ревью #79,
 * Cursor): открыли клавишей — следующий Enter выберет активный пункт, набрали
 * запрос — Enter возьмёт первый пункт выдачи. В обоих случаях на `hover: none`
 * рамка нужна сразу. Открытие пальцем признак не ставит.
 */
describe('Select sheet keyboard mark on open and typing', () => {
  it.each(['{Enter}', ' ', '{ArrowDown}', '{ArrowUp}'])(
    'marks the list opened by %s from the field',
    async (key) => {
      const user = userEvent.setup();
      render(<Select label="City" options={options} presentation="sheet" />);
      screen.getByRole('combobox').focus();

      await user.keyboard(key);

      expect(screen.getByRole('listbox')).toHaveClass(selectClassNames.listKeyboard);
    },
  );

  it('marks the list once a query is typed in the sheet search', async () => {
    const user = userEvent.setup();
    render(<Select id="c" variant="search" label="City" options={options} presentation="sheet" />);
    await user.click(document.getElementById('c') as HTMLElement);
    expect(screen.getByRole('listbox')).not.toHaveClass(selectClassNames.listKeyboard);

    await user.keyboard('Opt');

    expect(screen.getByRole('listbox')).toHaveClass(selectClassNames.listKeyboard);
  });

  it('leaves a list opened by a press unmarked', async () => {
    const user = userEvent.setup();
    render(<Select label="City" options={options} presentation="sheet" />);

    await user.click(screen.getByRole('combobox'));

    expect(screen.getByRole('listbox')).not.toHaveClass(selectClassNames.listKeyboard);
  });
});

/**
 * Нажатия в листе. Слой уехал порталом, но синтетические события React
 * всплывают по дереву компонентов, а не по DOM: без остановки нажатие на
 * затемнение или заголовок доходило бы до `onClick` строки или карточки, в
 * которой стоит поле, а `pointerdown` — до перетаскивания. Гасит их только
 * слой листа: само поле и панель ведут себя как раньше.
 */
describe('Select sheet presses', () => {
  const presses = ['pointerDown', 'pointerUp', 'mouseDown', 'mouseUp', 'click'] as const;

  /** Строка-зонд вокруг поля: ловит всё, что всплывает к ней по дереву React. */
  const renderInRow = (presentation: 'sheet' | 'panel') => {
    const onRow = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: зонд-предок, ловит всплытие по дереву React
      // biome-ignore lint/a11y/useKeyWithClickEvents: зонд-предок, клавиатура ему не нужна
      <div
        onPointerDown={onRow}
        onPointerUp={onRow}
        onMouseDown={onRow}
        onMouseUp={onRow}
        onClick={onRow}
      >
        <Select label="City" options={options} presentation={presentation} />
      </div>,
    );
    return onRow;
  };

  it.each(
    presses.flatMap((press) => [
      [press, 'backdrop', sheetClassNames.backdrop] as const,
      [press, 'title', actionSheetClassNames.title] as const,
    ]),
  )('keeps %s on the sheet %s from the row around the field', async (press, _, className) => {
    const user = userEvent.setup();
    const onRow = renderInRow('sheet');
    await user.click(screen.getByRole('combobox'));
    onRow.mockClear();

    fireEvent[press](sheetPartOf(className));

    expect(onRow).not.toHaveBeenCalled();
  });

  // Настоящий тап по заголовку: вся цепочка — нажатие, отпускание, `click` —
  // остаётся в листе, и лист открыт.
  it('keeps a whole tap on the sheet title inside the sheet', async () => {
    const user = userEvent.setup();
    const onRow = renderInRow('sheet');
    await user.click(screen.getByRole('combobox'));
    onRow.mockClear();

    await user.click(sheetPartOf(actionSheetClassNames.title));

    expect(onRow).not.toHaveBeenCalled();
    expect(layerOf()).not.toBeNull();
  });

  // Гасится только слой листа. Нажатие на само поле доходит до строки в обоих
  // видах, а панель осталась прежней: её нажатие всплывает по дереву, как у
  // любого портала (`click` пункта гасит сам пункт — и там, и там).
  it.each([
    ['sheet', false],
    ['panel', true],
  ] as const)(
    'lets presses on the field reach the row; a %s option press reaches it: %s',
    async (presentation, reaches) => {
      const user = userEvent.setup();
      const onRow = renderInRow(presentation);

      await user.click(screen.getByRole('combobox'));
      expect(onRow).toHaveBeenCalled();
      onRow.mockClear();

      fireEvent.pointerDown(screen.getByRole('option', { name: 'Option 2' }));

      expect(onRow).toHaveBeenCalledTimes(reaches ? 1 : 0);
    },
  );
});

/**
 * Нажатие в листе не уводит фокус — кроме строки поиска, где оно ставит
 * каретку. Ручка, заголовок и поля листа не фокусируемы: по умолчанию нажатие
 * на них роняло бы фокус в `body`, стрелки и Enter переставали бы доходить до
 * списка, а закрытие не нашло бы, откуда вернуть фокус на поле.
 */
describe('Select sheet keeps the focus', () => {
  it.each([
    ['grabber', actionSheetClassNames.grabber],
    ['title', actionSheetClassNames.title],
    ['surface around the list', actionSheetClassNames.root],
  ])('keeps the focus on the field on a press on the %s', async (_, className) => {
    const user = userEvent.setup();
    render(<Select label="City" options={options} presentation="sheet" />);
    const field = screen.getByRole('combobox');
    await user.click(field);
    expect(field).toHaveFocus();

    await user.click(sheetPartOf(className));

    expect(layerOf()).not.toBeNull();
    expect(field).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(field).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Option 2' }).id,
    );

    await user.keyboard('{Escape}');
    expect(layerOf()).toBeNull();
    expect(field).toHaveFocus();
  });

  it('keeps the focus in the sheet search on a press on the title', async () => {
    const user = userEvent.setup();
    render(
      <Select id="city" label="City" variant="search" options={options} presentation="sheet" />,
    );
    await user.click(fieldOf('city'));
    const search = document.getElementById('city-search') as HTMLInputElement;
    expect(search).toHaveFocus();

    await user.click(sheetPartOf(actionSheetClassNames.title));

    expect(search).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(search).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Option 2' }).id,
    );

    await user.click(backdropOf());
    expect(layerOf()).toBeNull();
    expect(fieldOf('city')).toHaveFocus();
  });

  // Строка поиска — единственное место листа, где нажатие своё: ставит каретку.
  it('leaves a press on the sheet search alone', async () => {
    const user = userEvent.setup();
    render(
      <Select id="city" label="City" variant="search" options={options} presentation="sheet" />,
    );
    await user.click(fieldOf('city'));

    expect(fireEvent.mouseDown(document.getElementById('city-search') as HTMLElement)).toBe(true);
  });
});

/**
 * Выключенное поле не открывается, но закрыться ему не мешают: multi с
 * сохранением на каждый выбор выключает поле на время запроса, и лист,
 * открытый до этого, иначе нечем было бы закрыть — затемнение перекрывает
 * экран, а Esc на таче нет.
 */
describe('Select sheet of a field disabled while open', () => {
  /** Поле выключается первым же выбором — как на время сохранения. */
  const SavingTags = ({ onOpenChange }: { onOpenChange: (open: boolean) => void }) => {
    const [saving, setSaving] = useState(false);
    return (
      <Select
        label="Tags"
        variant="multi"
        options={options}
        presentation="sheet"
        disabled={saving}
        onChange={() => setSaving(true)}
        onOpenChange={onOpenChange}
      />
    );
  };

  it.each([
    ['the backdrop', async (user: ReturnType<typeof userEvent.setup>) => user.click(backdropOf())],
    ['Escape', async (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
  ])('closes on %s after a pick disabled the field', async (_, close) => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<SavingTags onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Option 2' }));
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-disabled', 'true');
    expect(layerOf()).not.toBeNull();

    await close(user);

    expect(layerOf()).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  // Открыться выключенному по-прежнему нельзя.
  it('still keeps the disabled field from opening again', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<SavingTags onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByRole('option', { name: 'Option 2' }));
    await user.click(backdropOf());
    onOpenChange.mockClear();

    await user.click(screen.getByRole('combobox'));

    expect(layerOf()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

/**
 * Лист, снятый мимо `setOpen`: управляемый `open` родитель гасит и сам (сброс
 * формы, таймер). Строка поиска уходит из документа вместе с листом, и фокус
 * без возврата упал бы в `body` — следующий Tab пошёл бы от конца документа.
 */
describe('Select sheet closed by the parent', () => {
  const renderControlled = (open: boolean) => (
    <>
      <button type="button">Elsewhere</button>
      <Select
        id="city"
        label="City"
        variant="search"
        options={options}
        presentation="sheet"
        open={open}
        onOpenChange={vi.fn()}
      />
    </>
  );

  it('returns the focus from the sheet search to the field', () => {
    const { rerender } = render(renderControlled(true));
    expect(document.getElementById('city-search')).toHaveFocus();

    rerender(renderControlled(false));

    expect(layerOf()).toBeNull();
    expect(fieldOf('city')).toHaveFocus();
  });

  // Фокус, который ушёл куда-то сам (окно, открытое выбором), не трогают.
  it('leaves the focus that went elsewhere by itself', () => {
    const { rerender } = render(renderControlled(true));
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    elsewhere.focus();

    rerender(renderControlled(false));

    expect(layerOf()).toBeNull();
    expect(elsewhere).toHaveFocus();
  });
});

/**
 * Поисковые варианты в листе: поле под затемнением, набор в нём не видно —
 * строка поиска уезжает в лист, а поле остаётся кнопкой со значением.
 */
describe('Select sheet with search', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'visualViewport');
  });

  it('moves the search into the sheet and focuses it on open', async () => {
    const user = userEvent.setup();
    render(
      <Select id="city" label="City" variant="search" options={options} presentation="sheet" />,
    );
    const field = fieldOf('city');
    expect(field).toHaveAttribute('role', 'combobox');
    expect(field.querySelector('input')).toBeNull();

    await user.click(field);

    const search = document.getElementById('city-search');
    expect(search?.tagName).toBe('INPUT');
    expect(layerOf()?.contains(search as Node)).toBe(true);
    expect(search).toHaveAttribute('role', 'combobox');
    // Подпись над полем осталась под затемнением: у строки листа своё имя.
    expect(search).toHaveAccessibleName('City');
    expect(search).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
    expect(search).toHaveAttribute('aria-expanded', 'true');
    expect(search).toHaveFocus();
    // Активный пункт ведёт строка поиска — у поля его нет.
    expect(field).not.toHaveAttribute('aria-activedescendant');
    expect(search).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Option 1' }).id,
    );
  });

  // Строка листа появляется только с целью портала, проходом позже открытия:
  // фокус обязан дождаться её, а не остаться на поле под затемнением.
  it('focuses the sheet search of a select opened by default', () => {
    render(
      <Select
        id="city"
        label="City"
        variant="search"
        options={options}
        defaultOpen
        presentation="sheet"
      />,
    );

    expect(document.getElementById('city-search')).toHaveFocus();
  });

  it('picks with the arrows and Enter in the sheet search', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Select
        id="city"
        label="City"
        variant="search"
        options={options}
        presentation="sheet"
        onChange={onChange}
      />,
    );
    await user.click(fieldOf('city'));

    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    expect(onChange).toHaveBeenCalledWith('3');
    expect(layerOf()).toBeNull();
    expect(fieldOf('city')).toHaveTextContent('Option 3');
  });

  it('shows the placeholder, then the chosen label in the field', async () => {
    const user = userEvent.setup();
    render(
      <Select
        id="city"
        label="City"
        variant="search"
        placeholder="Find a city"
        options={options}
        presentation="sheet"
      />,
    );
    expect(fieldOf('city')).toHaveTextContent('Find a city');

    await user.click(fieldOf('city'));
    await user.click(screen.getByRole('option', { name: 'Option 3' }));

    expect(fieldOf('city')).toHaveTextContent('Option 3');
    expect(fieldOf('city').querySelector('input')).toBeNull();
  });

  // Чипы остаются в поле: выбранное видно и под затемнением, строка — в листе.
  it('keeps the chips of a multi-search in the field and the search in the sheet', async () => {
    const user = userEvent.setup();
    render(
      <Select
        id="tags"
        label="Tags"
        variant="multi-search"
        options={options}
        defaultValue={['1', '2']}
        presentation="sheet"
      />,
    );
    const field = fieldOf('tags');

    await user.click(field);

    expect(field.querySelector(`.${selectClassNames.chips}`)).toHaveTextContent('Option 1');
    expect(field.querySelector('input')).toBeNull();
    const search = document.getElementById('tags-search');
    expect(layerOf()?.contains(search as Node)).toBe(true);
    // Чипов рядом со строкой в листе нет — гасить подсказку нечему.
    expect(search).toHaveAttribute('placeholder', 'Search...');
    expect(search).toHaveFocus();

    await user.click(screen.getByRole('option', { name: 'Option 3' }));
    expect(layerOf()).not.toBeNull();
    expect(field.querySelector(`.${selectClassNames.chips}`)).toHaveTextContent('Option 3');
  });

  it('shows the placeholder in the field of an empty multi-search', () => {
    render(
      <Select
        id="tags"
        label="Tags"
        variant="multi-search"
        placeholder="Pick tags"
        options={options}
        presentation="sheet"
      />,
    );

    expect(fieldOf('tags')).toHaveTextContent('Pick tags');
  });

  // Поле-кнопка строки не держит: пробел на нём открывает список. В строке
  // листа пробел — символ ввода.
  it('opens on Space on the field and types Space in the sheet search', async () => {
    const user = userEvent.setup();
    render(
      <Select id="city" label="City" variant="search" options={options} presentation="sheet" />,
    );
    fieldOf('city').focus();

    await user.keyboard(' ');

    const search = document.getElementById('city-search') as HTMLInputElement;
    expect(search).toHaveFocus();
    expect(search.value).toBe('');

    await user.keyboard('Option 2');

    expect(search.value).toBe('Option 2');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Option 2']);
  });

  // Лист уходит из документа вместе с фокусом строки поиска: без возврата он
  // упал бы в `body`, и следующий Tab пошёл бы от конца документа.
  it.each([
    ['Escape', async (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
    [
      'a pick',
      async (user: ReturnType<typeof userEvent.setup>) =>
        user.click(screen.getByRole('option', { name: 'Option 2' })),
    ],
    ['the backdrop', async (user: ReturnType<typeof userEvent.setup>) => user.click(backdropOf())],
  ])('returns the focus from the sheet search to the field on %s', async (_, close) => {
    const user = userEvent.setup();
    render(
      <Select id="city" label="City" variant="search" options={options} presentation="sheet" />,
    );
    await user.click(fieldOf('city'));
    expect(document.getElementById('city-search')).toHaveFocus();

    await close(user);

    expect(layerOf()).toBeNull();
    expect(fieldOf('city')).toHaveFocus();
  });

  // Набранная строка сбрасывается закрытием, как у панели.
  it('clears the query on close', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    render(
      <Select
        id="city"
        label="City"
        variant="search"
        options={options}
        presentation="sheet"
        onSearchChange={onSearchChange}
      />,
    );
    await user.click(fieldOf('city'));
    await user.keyboard('Opt{Escape}');

    expect(onSearchChange).toHaveBeenLastCalledWith('');
  });

  // Новая строка поиска начинает выдачу сначала и доводит активный пункт до
  // видимой зоны, даже когда индекс остался прежним (первый пункт выдачи). У
  // панели прокрутку перезапускает новый замер, у листа плана нет — без
  // отдельной просьбы список так и остался бы пролистанным пальцем.
  it('scrolls the sheet list back to the keyboard option when the query restarts on it', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 10 }, (_, index) => ({
      value: String(index + 1),
      label: `Option ${index + 1}`,
    }));
    render(<Select id="city" label="City" variant="search" options={many} presentation="sheet" />);
    await user.click(fieldOf('city'));
    const list = screen.getByRole('listbox');
    mockListGeometry(list, 100, 40);
    const first = screen.getByRole('option', { name: 'Option 1' });
    expect(first).toHaveClass(selectClassNames.optionActive);
    // Пролистали пальцем: активный первый пункт ушёл из виду.
    list.scrollTop = 200;

    await user.keyboard('O');

    expect(first).toHaveClass(selectClassNames.optionActive);
    expect(list.scrollTop).toBe(0);
  });

  // Клавиатура iOS ужимает только visual viewport: лист, прижатый к низу слоя,
  // ушёл бы под неё вместе со строкой поиска.
  it('lifts the sheet above the on-screen keyboard', async () => {
    const user = userEvent.setup();
    const viewport = installVisualViewport(window.innerHeight);
    render(
      <Select id="city" label="City" variant="search" options={options} presentation="sheet" />,
    );
    await user.click(fieldOf('city'));
    const layer = layerOf() as HTMLElement;
    expect(layer.style.paddingBottom).toBe('');

    viewport.resizeTo(window.innerHeight - 300);
    expect(layer.style.paddingBottom).toBe('300px');

    viewport.resizeTo(window.innerHeight);
    expect(layer.style.paddingBottom).toBe('');
  });

  // Панели подъём не нужен: она стоит у поля, а не у низа экрана.
  it('leaves the panel alone when the keyboard comes up', async () => {
    const user = userEvent.setup();
    installVisualViewport(window.innerHeight - 300);
    render(<Select label="City" options={options} presentation="panel" />);

    await user.click(screen.getByRole('combobox'));

    const panel = document.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel?.style.paddingBottom).toBe('');
  });
});

/**
 * Открытый лист не сжимается (ADR-058, «Риски», п. 2; K-09). Лист прижат к
 * низу и высотой по содержимому: пока сужается выдача, его верх со строкой
 * поиска ехал бы вниз. Раскладку jsdom не считает — высоту поверхности
 * сообщает подменённый наблюдатель, удержание видно по инлайн-`min-height`.
 */
describe('Select sheet keeps its height', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const surfaceOf = (): HTMLElement => childOf(layerOf(), sheetClassNames.surface) as HTMLElement;

  // «Доска»: 347 → 179 px. Удержание переживает каждый набранный символ —
  // эффект выдачи перезапускается на каждом, а удержание у листа своё, — и
  // пустая выдача остаётся в листе прежней высоты.
  it('keeps the height it reached while the query narrows the list', async () => {
    const user = userEvent.setup();
    const sheet = installSheetResize();
    render(
      <Select id="city" label="City" variant="search" options={options} presentation="sheet" />,
    );
    await user.click(fieldOf('city'));
    const surface = surfaceOf();

    sheet.resize(surface, 347);
    expect(surface.style.minHeight).toBe('min(347px, 50%)');

    await user.keyboard('Option 2');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    sheet.resize(surface, 179);
    expect(surface.style.minHeight).toBe('min(347px, 50%)');

    await user.keyboard('x');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    sheet.resize(surface, 120);
    expect(surface.style.minHeight).toBe('min(347px, 50%)');
  });

  // Высота, снятая до клавиатуры или поворота, выше потолка лист не поднимает:
  // `min-height` в CSS сильнее `max-height`, поэтому удержание — через `min()`.
  // Раскладку jsdom не считает: здесь видно только, что адаптер пишет `min()` с
  // потолком свёрнутого листа (50%, L3-24g) — открытый лист свёрнут; совпадение
  // потолка с `max-height` сторожит тест стилей.
  it('holds through min() with the ceiling of the sheet', async () => {
    const user = userEvent.setup();
    const sheet = installSheetResize();
    render(
      <Select id="city" label="City" variant="search" options={options} presentation="sheet" />,
    );
    await user.click(fieldOf('city'));
    const surface = surfaceOf();

    sheet.resize(surface, 900);

    expect(surface.style.minHeight).toBe('min(900px, 50%)');
  });

  // Закрытие снимает удержание, и следующее открытие снова по содержимому.
  it('drops the hold on close and starts afresh on the next open', async () => {
    const user = userEvent.setup();
    const sheet = installSheetResize();
    render(
      <Select id="city" label="City" variant="search" options={options} presentation="sheet" />,
    );
    await user.click(fieldOf('city'));
    const surface = surfaceOf();
    sheet.resize(surface, 347);

    await user.keyboard('{Escape}');

    expect(layerOf()).toBeNull();
    expect(surface.style.minHeight).toBe('');
    expect(sheet.observes(surface)).toBe(false);

    await user.click(fieldOf('city'));
    const next = surfaceOf();
    expect(next.style.minHeight).toBe('');
    sheet.resize(next, 179);
    expect(next.style.minHeight).toBe('min(179px, 50%)');
  });

  // Панель от 768 стоит у поля, и её высоту держит план, а не удержание листа.
  it('leaves the panel alone', async () => {
    const user = userEvent.setup();
    const sheet = installSheetResize();
    render(<Select label="City" variant="search" options={options} presentation="panel" />);

    await user.click(screen.getByRole('combobox'));

    const panel = document.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel).not.toBeNull();
    expect(sheet.observes(panel)).toBe(false);
    expect(panel?.style.minHeight).toBe('');
  });

  it('drops the hold as the window crosses 768 while open', async () => {
    const user = userEvent.setup();
    const media = installSheetMedia(true);
    const sheet = installSheetResize();
    render(<Select id="city" label="City" variant="search" options={options} />);
    await user.click(fieldOf('city'));
    const surface = surfaceOf();
    sheet.resize(surface, 347);

    media.set(false);

    expect(layerOf()).toBeNull();
    expect(surface.style.minHeight).toBe('');
    expect(sheet.observes(surface)).toBe(false);
    const panel = document.querySelector<HTMLElement>(`.${selectClassNames.dropdown}`);
    expect(panel?.style.minHeight).toBe('');
  });
});

describe('Select sheet presentation', () => {
  // По умолчанию вид решает ширина окна: `max-width: 767px` (прототип :1911).
  it('turns into a sheet on a narrow window by itself', async () => {
    const user = userEvent.setup();
    installSheetMedia(true);
    render(<Select label="City" options={options} />);

    await user.click(screen.getByRole('combobox'));

    expect(layerOf()).not.toBeNull();
    expect(document.querySelector(`.${selectClassNames.dropdown}`)).toBeNull();
  });

  it('keeps the panel on a wide window by itself', async () => {
    const user = userEvent.setup();
    installSheetMedia(false);
    render(<Select label="City" options={options} />);

    await user.click(screen.getByRole('combobox'));

    expect(layerOf()).toBeNull();
    expect(document.querySelector(`.${selectClassNames.dropdown}`)).not.toBeNull();
  });

  // Заданный вид ширину окна не слушает.
  it('lets an explicit panel win over a narrow window', async () => {
    const user = userEvent.setup();
    installSheetMedia(true);
    render(<Select label="City" options={options} presentation="panel" />);

    await user.click(screen.getByRole('combobox'));

    expect(layerOf()).toBeNull();
  });

  // Переход через 768 открытый список не закрывает, а меняет его вид: строка
  // поиска переезжает между полем и листом, фокус и набранное — вместе с ней.
  it('moves an open search between the field and the sheet as the window crosses 768', async () => {
    const user = userEvent.setup();
    const media = installSheetMedia(false);
    const onOpenChange = vi.fn();
    render(
      <Select
        id="city"
        label="City"
        variant="search"
        options={options}
        onOpenChange={onOpenChange}
      />,
    );
    await user.click(fieldOf('city'));
    await user.keyboard('Option 2');
    expect(fieldOf('city').tagName).toBe('INPUT');

    media.set(true);

    const search = document.getElementById('city-search') as HTMLInputElement;
    expect(layerOf()?.contains(search)).toBe(true);
    expect(search).toHaveFocus();
    expect(search.value).toBe('Option 2');
    expect(fieldOf('city').tagName).toBe('DIV');

    media.set(false);

    expect(layerOf()).toBeNull();
    expect(fieldOf('city')).toHaveFocus();
    expect((fieldOf('city') as HTMLInputElement).value).toBe('Option 2');
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  // Поверхность встроенного — контейнер (поповер), и лист даёт уже он.
  it('never turns an embedded list into a sheet', () => {
    installSheetMedia(true);
    const { container } = render(
      <Select embedded aria-label="Исполнитель" options={options} presentation="sheet" />,
    );

    expect(document.querySelector(`.${sheetClassNames.layer}`)).toBeNull();
    expect(container.contains(screen.getByRole('listbox'))).toBe(true);
    expect(screen.getByRole('combobox', { name: 'Исполнитель' }).tagName).toBe('INPUT');
  });
});

/**
 * Лист селекта внутри модалки кита (ADR-058, решение 3): «Новая задача» трекера
 * на телефоне — сама лист по ADR-028, и селект в ней открывает лист поверх.
 * Слой уезжает в `<dialog>`, а не в `body` (иначе был бы инертен), Esc забирает
 * лист — нажатие помечено `preventDefault`, и платформа не шлёт диалогу
 * `cancel`, — а фокус возвращается на поле внутри модалки.
 */
describe('Select sheet inside a kit modal', () => {
  it('stacks over the modal, takes Esc from it and returns the focus into it', async () => {
    const user = userEvent.setup();
    const { Modal } = await import('../../Modal');
    const onClose = vi.fn();

    render(
      <Modal open title="Новая задача" closeLabel="Закрыть" onClose={onClose}>
        <Select presentation="sheet" label="Колонка" options={options} />
      </Modal>,
    );

    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    const field = dialog.querySelector<HTMLElement>('[role="combobox"]') as HTMLElement;
    await user.click(field);

    const layer = layerOf();
    expect(layer).not.toBeNull();
    expect(dialog.contains(layer)).toBe(true);

    let escapeEvent: KeyboardEvent | null = null;
    const spy = (event: KeyboardEvent): void => {
      escapeEvent = event;
    };
    document.addEventListener('keydown', spy);
    await user.keyboard('{Escape}');
    document.removeEventListener('keydown', spy);

    expect(layerOf()).toBeNull();
    expect((escapeEvent as KeyboardEvent | null)?.defaultPrevented).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    expect(field).toHaveFocus();
  });
});

/**
 * Tab из листа (ревью #79): затемнение во весь экран не должно оставаться над
 * страницей, когда фокус ушёл на элемент под ним. Лист закрывается, а фокус идёт
 * своим порядком — от поля, как у панели.
 */
describe('Select sheet and Tab', () => {
  it('closes on Tab from the field and lets the focus move on', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Select presentation="sheet" label="City" options={options} />
        <button type="button">After</button>
      </>,
    );

    await user.click(screen.getByRole('combobox'));
    expect(layerOf()).not.toBeNull();

    await user.tab();

    expect(layerOf()).toBeNull();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  // Из строки поиска Tab сначала возвращает фокус на поле, а дальше браузер
  // ведёт его своим порядком уже от поля: проверено в Chrome (Storybook,
  // Search Sheet + кнопка после поля — фокус на ней). `user-event` в jsdom
  // считает следующий узел от цели события, а не от фокуса после
  // обработчиков, поэтому здесь проверяется только наша часть: лист снят,
  // фокус на поле до шага навигации.
  it('closes on Tab from the sheet search and hands the focus to the field first', async () => {
    const user = userEvent.setup();
    render(<Select id="c" variant="search" presentation="sheet" label="City" options={options} />);

    await user.click(document.getElementById('c') as HTMLElement);
    const search = document.getElementById('c-search') as HTMLElement;
    expect(search).toHaveFocus();

    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    act(() => {
      search.dispatchEvent(tab);
    });

    expect(tab.defaultPrevented).toBe(false);
    expect(layerOf()).toBeNull();
    expect(document.getElementById('c')).toHaveFocus();
  });

  it('closes on Shift+Tab and moves back from the field', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <Select presentation="sheet" label="City" options={options} />
      </>,
    );

    await user.click(screen.getByRole('combobox'));
    await user.tab({ shift: true });

    expect(layerOf()).toBeNull();
    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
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

describe('Select sheet detents and swipe', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // L3-24g: нажатие на ручку раскрывает лист, повторное — сворачивает.
  it('toggles the detent on a press on the handle', async () => {
    const user = userEvent.setup();
    render(<Select id="city" label="City" options={options} presentation="sheet" />);
    await user.click(fieldOf('city'));
    const surface = childOf(layerOf(), sheetClassNames.surface) as HTMLElement;
    const handle = screen.getByRole('button', { name: 'Expand' });

    await user.click(handle);

    expect(surface).toHaveClass(sheetClassNames.surfaceExpanded);
    expect(handle).toHaveAttribute('aria-expanded', 'true');
    expect(handle).toHaveAccessibleName('Collapse');

    await user.click(handle);

    expect(surface).toHaveClass(sheetClassNames.surfaceCollapsed);
    expect(handle).toHaveAttribute('aria-expanded', 'false');
  });

  // Лист немодален: нажатие на ручку фокус со строки поиска не уводит —
  // набор продолжается, клавиатура на таче не прячется.
  it('keeps the focus in the search of the sheet on a press on the handle', async () => {
    const user = userEvent.setup();
    render(
      <Select
        id="city"
        label="City"
        variant="search"
        options={options}
        presentation="sheet"
        expandLabel="Развернуть"
        collapseLabel="Свернуть"
      />,
    );
    await user.click(fieldOf('city'));
    const search = layerOf()?.querySelector('input') as HTMLInputElement;
    expect(search).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Развернуть' }));

    expect(search).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Свернуть' })).toBeInTheDocument();
  });

  // Tab с ручки — как с выхода: лист закрывается, фокус — на поле.
  it('closes the sheet on Tab from the handle', async () => {
    const user = userEvent.setup();
    render(<Select id="city" label="City" options={options} presentation="sheet" />);
    await user.click(fieldOf('city'));
    const handle = screen.getByRole('button', { name: 'Expand' });
    handle.focus();

    await user.tab();

    expect(layerOf()).toBeNull();
  });

  // L3-15: смахнутый вниз лист закрывается, как нажатием на затемнение.
  it('closes the sheet swiped down by the handle', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Select
        id="city"
        label="City"
        options={options}
        presentation="sheet"
        onOpenChange={onOpenChange}
      />,
    );
    await user.click(fieldOf('city'));

    swipe(screen.getByRole('button', { name: 'Expand' }), 100, 260);

    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(layerOf()).toBeNull();
  });

  // Заголовок — тоже зона жеста.
  it('closes the sheet swiped down by the title', async () => {
    const user = userEvent.setup();
    render(<Select id="city" label="City" options={options} presentation="sheet" />);
    await user.click(fieldOf('city'));

    swipe(sheetPartOf(actionSheetClassNames.title), 100, 260);

    expect(layerOf()).toBeNull();
  });

  // Каждое открытие — со свёрнутого листа.
  it('opens collapsed again', async () => {
    const user = userEvent.setup();
    render(<Select id="city" label="City" options={options} presentation="sheet" />);
    await user.click(fieldOf('city'));
    await user.click(screen.getByRole('button', { name: 'Expand' }));
    await user.click(backdropOf());
    expect(layerOf()).toBeNull();

    await user.click(fieldOf('city'));

    expect(childOf(layerOf(), sheetClassNames.surface)).toHaveClass(
      sheetClassNames.surfaceCollapsed,
    );
  });
});
