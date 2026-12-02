import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { drawerClassNames } from '../../../core/Drawer';
import { Popover } from '../../Popover/Popover';
import { Select } from '../../Select/Select';
import { Drawer } from '../Drawer';

const renderDrawer = (open: boolean, onClose = vi.fn(), onExited = vi.fn()) => {
  const view = render(
    <Drawer
      open={open}
      title="Организация"
      closeLabel="Закрыть"
      onClose={onClose}
      onExited={onExited}
    >
      <p>Содержимое</p>
    </Drawer>,
  );
  const rerenderDrawer = (nextOpen: boolean): void => {
    view.rerender(
      <Drawer
        open={nextOpen}
        title="Организация"
        closeLabel="Закрыть"
        onClose={onClose}
        onExited={onExited}
      >
        <p>Содержимое</p>
      </Drawer>,
    );
  };
  return { ...view, onClose, onExited, rerenderDrawer };
};

describe('Drawer (react)', () => {
  it('renders the panel and its content when open', () => {
    renderDrawer(true);

    expect(screen.getByRole('heading', { name: 'Организация' })).toBeInTheDocument();
    expect(screen.getByText('Содержимое')).toBeInTheDocument();
  });

  // Слой `fixed` перехватывает щелчки по всей странице, поэтому закрытая шторка
  // обязана исчезать из DOM, а не прятаться стилями.
  it('renders nothing while closed', () => {
    const { baseElement } = renderDrawer(false);

    expect(baseElement.querySelector(`.${drawerClassNames.layer}`)).toBeNull();
  });

  /**
   * Между просьбой закрыть и уходом шторки с экрана проходит до 0.3s, и всё это
   * время страница ещё под затемнением. Потребителю нужен отдельный сигнал: по
   * своему `open === false` он снял бы `inert` фона слишком рано.
   *
   * В jsdom стилей нет, `isDrawerAnimated` отвечает `none`, и выход завершается
   * тем же тактом — значит здесь проверяется факт и однократность события, а не
   * его задержка.
   */
  it('reports that it has left the screen', () => {
    const { onExited, rerenderDrawer, baseElement } = renderDrawer(true);

    expect(onExited).not.toHaveBeenCalled();

    rerenderDrawer(false);

    expect(onExited).toHaveBeenCalledTimes(1);
    expect(baseElement.querySelector(`.${drawerClassNames.layer}`)).toBeNull();
  });

  /**
   * Контракт события — «панель и затемнение сняты с документа», и он
   * проверяемый: обработчик обязан не находить слой. Здесь это даёт эффект,
   * который бежит после коммита; Vue-адаптер держит тот же момент через
   * `nextTick`.
   */
  it('has already left the document when the event arrives', () => {
    let layerAtEvent: boolean | null = null;
    let layer: Element | null = null;
    const onExited = vi.fn(() => {
      layerAtEvent = layer !== null && document.contains(layer);
    });
    const { rerenderDrawer, baseElement } = renderDrawer(true, vi.fn(), onExited);
    layer = baseElement.querySelector(`.${drawerClassNames.layer}`);

    rerenderDrawer(false);

    expect(layerAtEvent).toBe(false);
  });

  // Событие про выход, а не про размонтирование: снявший шторку и без него
  // знает, что её нет, а сам снимок отменяет выход, ради которого `open` и
  // сделан пропом.
  it('stays silent when it is unmounted while open', () => {
    const { onExited, unmount } = renderDrawer(true);

    unmount();

    expect(onExited).not.toHaveBeenCalled();
  });

  // Закрыть уже закрытую нечего: события быть не должно, иначе потребитель
  // снимал бы `inert` на каждом перерендере родителя.
  it('stays silent when it was not on the screen', () => {
    const { onExited, rerenderDrawer } = renderDrawer(false);

    rerenderDrawer(false);

    expect(onExited).not.toHaveBeenCalled();
  });

  // НЕ `<dialog>` намеренно: правило «Esc поверх модалки второго слоя не
  // закрывает шторку» проверяется селектором `dialog:modal`, и будь шторка сама
  // модальным диалогом, селектор находил бы её.
  it('is not built on a native dialog', () => {
    const { baseElement } = renderDrawer(true);

    expect(baseElement.querySelector('dialog')).toBeNull();
    expect(baseElement.querySelector(`.${drawerClassNames.layer}`)).toBeInTheDocument();
  });

  // Шторка «Страницы» вики на 768 — диалог для скринридера (WK-03.4, AMBT-133),
  // но немодальный: фокус не запирает (ADR-013, решение 2; ADR-027).
  it('is a non-modal dialog by role', () => {
    renderDrawer(true);

    expect(screen.getByRole('dialog', { name: 'Организация' })).not.toHaveAttribute('aria-modal');
  });

  it('names the panel by its heading', () => {
    const { baseElement } = renderDrawer(true);
    const panel = baseElement.querySelector(`.${drawerClassNames.panel}`);
    const heading = screen.getByRole('heading', { name: 'Организация' });

    expect(panel).toHaveAttribute('aria-labelledby', heading.id);
  });

  it('asks to close from the header button', async () => {
    const { onClose } = renderDrawer(true);

    await userEvent.click(screen.getByRole('button', { name: /Закрыть/ }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('asks to close on a backdrop click', async () => {
    const onClose = vi.fn();
    const { baseElement } = renderDrawer(true, onClose);

    await userEvent.click(baseElement.querySelector(`.${drawerClassNames.layer}`) as HTMLElement);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Щелчок внутри панели — не по затемнению: без проверки цели любая правка
  // внутри шторки закрывала бы её.
  it('keeps open on a click inside the panel', async () => {
    const { onClose } = renderDrawer(true);

    await userEvent.click(screen.getByText('Содержимое'));

    expect(onClose).not.toHaveBeenCalled();
  });

  it('asks to close on Escape', async () => {
    const { onClose } = renderDrawer(true);

    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Esc, закрывший открытый список внутри шторки, шторку не закрывает: иначе
  // одно нажатие уносило бы и список, и набранную правку. Второе — закрывает.
  it('lets an open select inside take the first Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Drawer open title="Задача" closeLabel="Закрыть" onClose={onClose}>
        <Select
          label="Колонка"
          options={[
            { value: 'todo', label: 'Бэклог' },
            { value: 'done', label: 'Готово' },
          ]}
        />
      </Drawer>,
    );
    const combobox = screen.getByRole('combobox');

    await user.click(combobox);
    expect(combobox).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');
    expect(combobox).toHaveAttribute('aria-expanded', 'false');
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Фокус уходит на саму панель, а не на первый орган управления: элемент при
  // программном фокусе матчит `:focus-visible`, и кольцо загоралось бы при
  // каждом открытии мышью.
  it('moves the focus onto the panel', () => {
    const { baseElement } = renderDrawer(true);

    expect(baseElement.querySelector(`.${drawerClassNames.panel}`)).toHaveFocus();
  });

  it('shows the subtitle only when it is given', () => {
    const { baseElement, rerender } = renderDrawer(true);
    expect(baseElement.querySelector(`.${drawerClassNames.subtitle}`)).toBeNull();

    rerender(
      <Drawer
        open
        title="Организация"
        subtitle="Организация · 12 человек"
        closeLabel="Закрыть"
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );

    expect(screen.getByText('Организация · 12 человек')).toBeInTheDocument();
  });

  // Слот, а не строка: у карточки задачи здесь ключ, копия ссылки и селект
  // колонки — то есть интерактивные органы управления.
  it('renders the overline slot above the title', () => {
    render(
      <Drawer
        open
        title="Починить импорт CSV"
        overline={<button type="button">DEV-14</button>}
        closeLabel="Закрыть"
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );

    expect(screen.getByRole('button', { name: 'DEV-14' })).toBeInTheDocument();
  });

  it('renders the actions footer only when given', () => {
    render(
      <Drawer
        open
        title="Починить импорт CSV"
        closeLabel="Закрыть"
        actions={<button type="button">Сохранить</button>}
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );

    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeInTheDocument();
  });
});

// Замечания ревью PR #40.

// Выход без кадров завершается сразу, не дожидаясь `animationend`.
//
// Раньше решение принимал `prefersReducedMotion()`, и «кадров нет по другой
// причине» под него не попадало: слой оставался в разметке до страховочного
// таймера, перехватывая щелчки по странице. Теперь решает вычисленный
// `animation-name` — он покрывает и снятые медиазапросом кадры, и
// переопределённый потребителем `--ovOut: none`.
//
// В jsdom стили пакета не применены и `animationName` равен `none`, поэтому
// здесь проверяется именно ветка «кадров нет».
it('unmounts at once when the exit has no frames', () => {
  const { baseElement, rerender } = renderDrawer(true);
  expect(baseElement.querySelector(`.${drawerClassNames.layer}`)).toBeInTheDocument();

  rerender(
    <Drawer open={false} title="Организация" closeLabel="Закрыть" onClose={vi.fn()}>
      <p>Содержимое</p>
    </Drawer>,
  );

  expect(baseElement.querySelector(`.${drawerClassNames.layer}`)).toBeNull();
});

describe('Drawer (react) — заголовок-поле, шапка с overline и подвал', () => {
  // Поле правки названия живёт внутри заголовка — `div` с ролью heading уровня 2:
  // у `h2` модель содержимого только фразовая, а поле несёт блочные узлы. Имя
  // шторки при этом — строка `title`: `aria-labelledby` на заголовок с полем брал
  // бы имя из значения поля, и шторка переименовывалась бы на каждый символ.
  it('renders the heading inside a level-2 heading div, not an h2', () => {
    const { baseElement } = render(
      <Drawer
        open
        title="Починить импорт CSV"
        heading={<div>Починить импорт CSV</div>}
        closeLabel="Закрыть"
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );

    expect(screen.getByRole('heading', { level: 2 }).tagName).toBe('DIV');
    expect(baseElement.querySelector('h2')).toBeNull();
  });

  it('renders the heading inside the title and names the panel by the title string', async () => {
    const { baseElement } = render(
      <Drawer
        open
        title="Починить импорт CSV"
        heading={<input aria-label="Название задачи" defaultValue="Починить импорт CSV" />}
        closeLabel="Закрыть"
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );
    const panel = baseElement.querySelector(`.${drawerClassNames.panel}`);
    const field = screen.getByRole('textbox', { name: 'Название задачи' });

    expect(screen.getByRole('heading', { level: 2 })).toContainElement(field);
    expect(panel).toHaveAttribute('aria-label', 'Починить импорт CSV');
    expect(panel).not.toHaveAttribute('aria-labelledby');

    await userEvent.type(field, ' с BOM');

    expect(screen.getByRole('dialog', { name: 'Починить импорт CSV' })).toBe(panel);
  });

  it('keeps the visible title as the name without a heading', () => {
    const { baseElement } = renderDrawer(true);

    expect(baseElement.querySelector(`.${drawerClassNames.panel}`)).not.toHaveAttribute(
      'aria-label',
    );
  });

  // Идиома `heading={editing && <input />}`: вне правки в пропе `false`. Слота
  // нет — на экране строка `title`, и она же имя панели через видимый заголовок.
  it('falls back to the title string when the heading is false', () => {
    const { baseElement } = render(
      <Drawer
        open
        title="Починить импорт CSV"
        heading={false}
        closeLabel="Закрыть"
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );
    const heading = screen.getByRole('heading', { level: 2 });

    expect(heading).toHaveTextContent('Починить импорт CSV');
    expect(baseElement.querySelector(`.${drawerClassNames.panel}`)).toHaveAttribute(
      'aria-labelledby',
      heading.id,
    );
  });

  // `overline={task?.key && …}` с пустым ключом: ряда нет, и шапка остаётся шапкой
  // «Организация», а не пустым рядом с одним «Закрыть» над заголовком.
  it('keeps the plain header for an empty overline', () => {
    const { baseElement } = render(
      <Drawer open title="Организация" overline="" closeLabel="Закрыть" onClose={vi.fn()}>
        <p>Содержимое</p>
      </Drawer>,
    );
    const header = baseElement.querySelector(`.${drawerClassNames.header}`) as HTMLElement;

    expect(header).not.toHaveClass(drawerClassNames.headerOverline);
    expect(header.querySelector(`.${drawerClassNames.overline}`)).toBeNull();
  });

  // Карточка задачи (прототип :1084–1099): «Закрыть ✕» в ряду overline у правого
  // края, заголовок под рядом на всю ширину.
  it('puts the close button into the overline row above the title', () => {
    const { baseElement } = render(
      <Drawer
        open
        title="Починить импорт CSV"
        overline={
          <>
            <span>DEV-14</span>
            <button type="button">⧉</button>
          </>
        }
        closeLabel="Закрыть"
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );
    const header = baseElement.querySelector(`.${drawerClassNames.header}`) as HTMLElement;
    const row = header.querySelector(`.${drawerClassNames.overline}`) as HTMLElement;
    const title = screen.getByRole('heading', { name: 'Починить импорт CSV' });

    expect(header).toHaveClass(drawerClassNames.headerOverline);
    expect(row.parentElement).toBe(header);
    // Узлы слота — прямые члены ряда, «Закрыть» последним.
    expect(Array.from(row.children).map((node) => node.textContent)).toStrictEqual([
      'DEV-14',
      '⧉',
      'Закрыть ✕',
    ]);
    expect(row).not.toContainElement(title);
    expect(row.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Зазор 16 до тела держит соседний комбинатор `__header--overline + __body`:
    // встань между ними обёртка — правило молча отвалится, и зазор вернётся к 14.
    expect(header.nextElementSibling).toBe(baseElement.querySelector(`.${drawerClassNames.body}`));
  });

  // Шторка «Организация» (прототип :823) — без overline раскладка прежняя:
  // колонка имени и «Закрыть» справа от неё. Её потребляет профиль.
  it('keeps the close button beside the title column without an overline', () => {
    const { baseElement } = renderDrawer(true);
    const header = baseElement.querySelector(`.${drawerClassNames.header}`) as HTMLElement;

    expect(header).not.toHaveClass(drawerClassNames.headerOverline);
    expect(header.querySelector(`.${drawerClassNames.overline}`)).toBeNull();
    expect(Array.from(header.children)).toStrictEqual([
      header.querySelector(`.${drawerClassNames.info}`),
      screen.getByRole('button', { name: /Закрыть/ }),
    ]);
  });

  // Подвал прибит к низу панели (решение владельца): после тела и вне его
  // прокрутки. Кнопки в обёртку с рамкой и полями прототипа (:1133) кладёт кит.
  it('wraps the actions into a footer after the scrolling body', () => {
    const { baseElement } = render(
      <Drawer
        open
        title="Задача"
        closeLabel="Закрыть"
        actions={<button type="button">Сохранить</button>}
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );
    const panel = baseElement.querySelector(`.${drawerClassNames.panel}`) as HTMLElement;
    const footer = baseElement.querySelector(`.${drawerClassNames.actions}`) as HTMLElement;

    // Шапка, тело и подвал — в раскладке `DrawerContent`, единственной в панели.
    const content = baseElement.querySelector(`.${drawerClassNames.content}`) as HTMLElement;
    expect(panel.children).toHaveLength(1);
    expect(panel.firstElementChild).toBe(content);
    expect(content.lastElementChild).toBe(footer);
    expect(baseElement.querySelector(`.${drawerClassNames.body}`)).not.toContainElement(footer);
    // Без левой группы — ни группы, ни распорки: только кнопки.
    expect(Array.from(footer.children)).toStrictEqual([
      screen.getByRole('button', { name: 'Сохранить' }),
    ]);
  });

  // Подвал карточки задачи (прототип :1134–1138): «→ В архив» и пометка слева,
  // распорка, «Отмена» и «Сохранить» справа.
  it('lays the start group out before a spacer and the actions', () => {
    const { baseElement } = render(
      <Drawer
        open
        title="Задача"
        closeLabel="Закрыть"
        actionsStart={
          <>
            <button type="button">→ В архив</button>
            <span>не сохранено</span>
          </>
        }
        actions={
          <>
            <button type="button">Отмена</button>
            <button type="button">Сохранить</button>
          </>
        }
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );
    const footer = baseElement.querySelector(`.${drawerClassNames.actions}`) as HTMLElement;
    const [start, spacer, ...buttons] = Array.from(footer.children);

    expect(start).toHaveClass(drawerClassNames.actionsStart);
    expect(Array.from(start?.children ?? []).map((node) => node.textContent)).toStrictEqual([
      '→ В архив',
      'не сохранено',
    ]);
    expect(spacer).toHaveClass(drawerClassNames.actionsSpacer);
    expect(buttons.map((node) => node.textContent)).toStrictEqual(['Отмена', 'Сохранить']);
  });

  // Одна левая группа — тоже подвал: пометка не должна пропадать без кнопок.
  it('renders the footer for the start group alone', () => {
    const { baseElement } = render(
      <Drawer
        open
        title="Задача"
        closeLabel="Закрыть"
        actionsStart={<span>не сохранено</span>}
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );

    expect(
      baseElement.querySelector(`.${drawerClassNames.actions} > .${drawerClassNames.actionsStart}`),
    ).toHaveTextContent('не сохранено');
  });

  it('renders no footer without either group', () => {
    const { baseElement } = renderDrawer(true);

    expect(baseElement.querySelector(`.${drawerClassNames.actions}`)).toBeNull();
  });

  // `actionsStart={dirty && <Text>…</Text>}` при чистой форме — не подвал: иначе
  // под телом висела бы пустая полоса с рамкой и полями 16/26.
  it('renders no footer for empty groups', () => {
    const { baseElement } = render(
      <Drawer
        open
        title="Задача"
        closeLabel="Закрыть"
        actions={false}
        actionsStart={[null, false]}
        onClose={vi.fn()}
      >
        <p>Содержимое</p>
      </Drawer>,
    );

    expect(baseElement.querySelector(`.${drawerClassNames.actions}`)).toBeNull();
  });
});

describe('Drawer (react) — закрытие по затемнению', () => {
  // Одной цели `click` недостаточно: `click` приходит на общего предка целей
  // нажатия и отпускания. Выделил текст в панели, отпустил над затемнением —
  // общим предком оказывается слой, и шторка закрылась бы вместе с правкой.
  it('keeps open when the press started inside the panel', () => {
    const onClose = vi.fn();
    const { baseElement } = renderDrawer(true, onClose);
    const layer = baseElement.querySelector(`.${drawerClassNames.layer}`) as HTMLElement;

    fireEvent.mouseDown(screen.getByText('Содержимое'));
    fireEvent.click(layer);

    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes when both the press and the click landed on the backdrop', () => {
    const onClose = vi.fn();
    const { baseElement } = renderDrawer(true, onClose);
    const layer = baseElement.querySelector(`.${drawerClassNames.layer}`) as HTMLElement;

    fireEvent.mouseDown(layer);
    fireEvent.click(layer);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Флаг обязан сбрасываться: иначе одно нажатие по затемнению разрешало бы
  // закрытие и на следующем щелчке, начатом внутри панели.
  it('does not carry the backdrop press over to the next click', () => {
    const onClose = vi.fn();
    const { baseElement } = renderDrawer(true, onClose);
    const layer = baseElement.querySelector(`.${drawerClassNames.layer}`) as HTMLElement;

    fireEvent.mouseDown(layer);
    fireEvent.click(layer);
    fireEvent.mouseDown(screen.getByText('Содержимое'));
    fireEvent.click(layer);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

/**
 * Подмена `visualViewport`: jsdom его не реализует, а шторка с полосой держится
 * над экранной клавиатурой именно по нему.
 */
class FakeVisualViewport extends EventTarget {
  offsetTop = 0;

  constructor(public height: number) {
    super();
  }
}

describe('Drawer dock (react)', () => {
  const renderWithDock = (dock: ReactNode) =>
    render(
      <Drawer
        open
        title="DEV-14"
        closeLabel="Закрыть"
        onClose={() => undefined}
        actions={<button type="button">Сохранить</button>}
        dock={dock}
      >
        <p>Лента</p>
      </Drawer>,
    );

  // NF-07: поле — между телом и подвалом, вне прокрутки тела.
  it('places the dock between the body and the footer', () => {
    renderWithDock(<textarea aria-label="Комментарий" />);

    const field = screen.getByRole('textbox', { name: 'Комментарий' });
    const dock = field.closest(`.${drawerClassNames.dock}`) as HTMLElement;
    expect(dock).not.toBeNull();
    expect(dock.previousElementSibling).toHaveClass(drawerClassNames.body);
    expect(dock.nextElementSibling).toHaveClass(drawerClassNames.actions);
    expect(screen.getByText('Лента').closest(`.${drawerClassNames.body}`)).not.toBeNull();
  });

  it('draws no dock without content', () => {
    renderWithDock(false);

    expect(document.querySelector(`.${drawerClassNames.dock}`)).toBeNull();
  });

  // NF-07.4: на 375 поле стоит над клавиатурой — слой отдаёт её полосу полем.
  it('lifts the drawer above the on-screen keyboard while it has a dock', () => {
    const viewport = new FakeVisualViewport(window.innerHeight - 300);
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    try {
      const { unmount } = renderWithDock(<textarea aria-label="Комментарий" />);
      const layer = document.querySelector<HTMLElement>(`.${drawerClassNames.layer}`);
      expect(layer?.style.paddingBottom).toBe('300px');
      unmount();
      cleanup();

      renderWithDock(false);
      expect(
        document.querySelector<HTMLElement>(`.${drawerClassNames.layer}`)?.style.paddingBottom,
      ).toBe('');
    } finally {
      Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined });
    }
  });

  // ADR-074: узкая панель — карточка человека.
  it('narrows the panel on the right', () => {
    render(
      <Drawer open width="narrow" title="Дарья Соколова" closeLabel="Закрыть" onClose={vi.fn()}>
        Карточка
      </Drawer>,
    );

    const panel = screen.getByRole('dialog', { name: 'Дарья Соколова' });
    expect(panel.parentElement).toHaveClass(drawerClassNames.layerNarrow);
  });

  // K-31: шторка слева без шапки кита — шапку и «Закрыть» рисует содержимое.
  it('opens on the left without the kit chrome and still closes on Esc', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Drawer
        open
        side="left"
        flush
        title="Страницы пространства «Разработка»"
        closeLabel="Закрыть"
        onClose={onClose}
      >
        <nav aria-label="Дерево">Страницы</nav>
      </Drawer>,
    );

    const panel = screen.getByRole('dialog', { name: 'Страницы пространства «Разработка»' });
    expect(panel).toHaveClass(drawerClassNames.panelFlush);
    expect(panel.parentElement).toHaveClass(drawerClassNames.layerLeft);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.queryByRole('button', { name: /Закрыть/ })).toBeNull();
    expect(panel.firstElementChild).toBe(screen.getByRole('navigation', { name: 'Дерево' }));

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

/**
 * Возврат фокуса после выхода (WK-03.4, AMBT-133): шторка не `<dialog>`, и
 * платформа фокус не вернёт — без кита он оставался на `body`.
 */
describe('Drawer focus return (react)', () => {
  const Pages = ({
    open,
    onExited,
    withOpener = true,
  }: {
    open: boolean;
    onExited?: () => void;
    withOpener?: boolean;
  }) => (
    <>
      {withOpener ? <button type="button">Страницы</button> : null}
      <button type="button">Другое</button>
      <Drawer
        open={open}
        title="Страницы"
        closeLabel="Закрыть"
        onClose={vi.fn()}
        onExited={onExited}
      >
        <p>Дерево</p>
      </Drawer>
    </>
  );

  it('returns the focus to what held it before the drawer opened', () => {
    const { rerender } = render(<Pages open={false} />);
    screen.getByRole('button', { name: 'Страницы' }).focus();

    rerender(<Pages open />);
    expect(screen.getByRole('dialog')).toHaveFocus();

    rerender(<Pages open={false} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Страницы' })).toHaveFocus();
  });

  it('leaves the focus the consumer moved on exit', () => {
    const onExited = (): void => screen.getByRole('button', { name: 'Другое' }).focus();
    const { rerender } = render(<Pages open={false} onExited={onExited} />);
    screen.getByRole('button', { name: 'Страницы' }).focus();

    rerender(<Pages open onExited={onExited} />);
    rerender(<Pages open={false} onExited={onExited} />);

    expect(screen.getByRole('button', { name: 'Другое' })).toHaveFocus();
  });

  it('does not reach for an opener that has left the document', () => {
    const { rerender } = render(<Pages open={false} />);
    screen.getByRole('button', { name: 'Страницы' }).focus();

    rerender(<Pages open />);
    rerender(<Pages open withOpener={false} />);
    rerender(<Pages open={false} withOpener={false} />);

    expect(document.body).toHaveFocus();
  });
});

/**
 * Шторка фокус не запирает (ADR-013, решение 2; ADR-027): рейл хоста рядом с
 * затемнением доступен с клавиатуры, у шторки есть Esc и «Закрыть».
 */
describe('Drawer focus (react)', () => {
  // Слой уезжает в конец `body` (AMBT-327), и страница в порядке Tab стоит до
  // него: Shift+Tab с первого органа панели уходит на рейл, Tab с последнего —
  // из панели прочь. Круга нет ни в одну сторону.
  it('lets Tab leave the panel for the rest of the page', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Drawer open title="Страницы" closeLabel="Закрыть" onClose={vi.fn()}>
          <button type="button">Первая страница</button>
          <button type="button">Последняя страница</button>
        </Drawer>
        <button type="button">Рейл</button>
      </>,
    );
    const panel = screen.getByRole('dialog', { name: 'Страницы' });

    screen.getByRole('button', { name: 'Закрыть' }).focus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Рейл' })).toHaveFocus();

    screen.getByRole('button', { name: 'Последняя страница' }).focus();
    await user.tab();
    expect(panel).not.toContainElement(document.activeElement as HTMLElement);
  });

  // Поповер в шторке уезжает порталом, но его нажатия всплывают по дереву React
  // до панели. Его круг Tab — его дело: шторка фокус к себе не тянет (ревью #111).
  it('leaves Tab of a nested popover to the popover', async () => {
    const user = userEvent.setup();
    const WithPopover = () => {
      const [anchor, setAnchor] = useState<HTMLElement | null>(null);
      return (
        <Drawer open title="Страницы" closeLabel="Закрыть" onClose={vi.fn()}>
          <button ref={setAnchor} type="button">
            Действия
          </button>
          <Popover
            open={anchor !== null}
            anchor={anchor}
            width={280}
            label="Действия со страницей"
            presentation="panel"
            onClose={vi.fn()}
          >
            <button type="button">Переименовать</button>
            <button type="button">В корзину</button>
          </Popover>
        </Drawer>
      );
    };
    render(<WithPopover />);
    const trash = await screen.findByRole('button', { name: 'В корзину' });

    trash.focus();
    await user.tab();

    expect(screen.getByRole('button', { name: 'Переименовать' })).toHaveFocus();
  });
});

/**
 * Портал (AMBT-327). Слой — `position: fixed`, но предок со стеклом
 * (`backdrop-filter: var(--bf)`) или `transform` становится для него содержащим
 * блоком: шторка колокольчика вставала в рамку верхней панели хоста (AMBT-326).
 * В jsdom раскладки нет, поэтому проверяется место слоя в документе — вне
 * такого предка, — а Esc, фокус и затемнение — что портал их не сломал.
 */
describe('Drawer portal (react)', () => {
  const GlassOpener = ({ container }: { container?: Element | null }) => {
    const [open, setOpen] = useState(false);
    return (
      <div data-testid="glass" style={{ backdropFilter: 'blur(12px)', transform: 'none' }}>
        <button type="button" onClick={() => setOpen(true)}>
          Уведомления
        </button>
        <Drawer
          open={open}
          title="Уведомления"
          closeLabel="Закрыть"
          container={container}
          onClose={() => setOpen(false)}
        >
          <button type="button">Отметить всё</button>
        </Drawer>
      </div>
    );
  };

  it('mounts the layer into document.body, outside the glass ancestor', async () => {
    const user = userEvent.setup();
    render(<GlassOpener />);

    await user.click(screen.getByRole('button', { name: 'Уведомления' }));

    const layer = document.querySelector(`.${drawerClassNames.layer}`) as HTMLElement;
    expect(layer.parentElement).toBe(document.body);
    expect(screen.getByTestId('glass')).not.toContainElement(layer);
  });

  it('mounts the layer into the given container', async () => {
    const user = userEvent.setup();
    const host = document.createElement('div');
    document.body.append(host);
    render(<GlassOpener container={host} />);

    await user.click(screen.getByRole('button', { name: 'Уведомления' }));

    expect(host.querySelector(`.${drawerClassNames.layer}`)).not.toBeNull();
    expect(screen.getByTestId('glass')).not.toContainElement(
      screen.getByRole('dialog', { name: 'Уведомления' }),
    );
    cleanup();
    host.remove();
  });

  it('treats a null container as no container', async () => {
    const user = userEvent.setup();
    render(<GlassOpener container={null} />);

    await user.click(screen.getByRole('button', { name: 'Уведомления' }));

    expect(document.querySelector(`.${drawerClassNames.layer}`)?.parentElement).toBe(document.body);
  });

  // Всё вне верхнего слоя при `showModal()` инертно: шторка из модалки остаётся
  // в ней, как до портала (ревью #143). jsdom `:modal` не знает — подмена `matches`.
  it('mounts into the open modal dialog it was opened from', async () => {
    const user = userEvent.setup();
    const dialog = document.createElement('dialog');
    const matches = dialog.matches.bind(dialog);
    vi.spyOn(dialog, 'matches').mockImplementation((selector) =>
      selector === ':modal' ? true : matches(selector),
    );
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    render(<GlassOpener />, { container: dialog.appendChild(document.createElement('div')) });

    await user.click(screen.getByRole('button', { name: 'Уведомления' }));

    const layer = document.querySelector(`.${drawerClassNames.layer}`) as HTMLElement;
    expect(layer.parentElement).toBe(dialog);
    expect(screen.getByTestId('glass')).not.toContainElement(layer);
    cleanup();
    dialog.remove();
  });

  // Ревью #143 (Cursor): модалка, открытая тем же обновлением, зовёт
  // `showModal()` позже, и `:modal` её ещё не видит. Цель — по строению: шторка
  // внутри `<dialog>` встаёт в него, модальный он уже или ещё нет.
  it('mounts into the dialog it stands in, even before the dialog is modal', () => {
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    render(
      <Drawer open title="Уведомления" closeLabel="Закрыть" onClose={vi.fn()}>
        <p>Содержимое</p>
      </Drawer>,
      { container: dialog.appendChild(document.createElement('div')) },
    );

    const layer = document.querySelector(`.${drawerClassNames.layer}`) as HTMLElement;
    expect(layer.parentElement).toBe(dialog);
    expect(document.querySelector(`.${drawerClassNames.panel}`)).toHaveFocus();
    cleanup();
    dialog.remove();
  });

  it('keeps focus, Escape and the focus return through the portal', async () => {
    const user = userEvent.setup();
    render(<GlassOpener />);
    const opener = screen.getByRole('button', { name: 'Уведомления' });

    await user.click(opener);
    const panel = screen.getByRole('dialog', { name: 'Уведомления' });
    expect(panel).toHaveFocus();
    expect(panel).not.toHaveAttribute('aria-modal');

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog', { name: 'Уведомления' })).toBeNull();
    await vi.waitFor(() => {
      expect(opener).toHaveFocus();
    });
  });

  it('closes on a backdrop press through the portal', async () => {
    const user = userEvent.setup();
    render(<GlassOpener />);

    await user.click(screen.getByRole('button', { name: 'Уведомления' }));
    await user.click(document.querySelector(`.${drawerClassNames.layer}`) as HTMLElement);

    expect(screen.queryByRole('dialog', { name: 'Уведомления' })).toBeNull();
  });
});
