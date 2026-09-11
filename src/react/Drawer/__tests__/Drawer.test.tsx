import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { drawerClassNames } from '../../../core/Drawer';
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
    const { container } = renderDrawer(false);

    expect(container.firstChild).toBeNull();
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
    const { onExited, rerenderDrawer, container } = renderDrawer(true);

    expect(onExited).not.toHaveBeenCalled();

    rerenderDrawer(false);

    expect(onExited).toHaveBeenCalledTimes(1);
    expect(container.firstChild).toBeNull();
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
    const { rerenderDrawer, container } = renderDrawer(true, vi.fn(), onExited);
    layer = container.querySelector(`.${drawerClassNames.layer}`);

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
    const { container } = renderDrawer(true);

    expect(container.querySelector('dialog')).toBeNull();
    expect(container.querySelector(`.${drawerClassNames.layer}`)).toBeInTheDocument();
  });

  it('names the panel by its heading', () => {
    const { container } = renderDrawer(true);
    const panel = container.querySelector(`.${drawerClassNames.panel}`);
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
    const { container } = renderDrawer(true, onClose);

    await userEvent.click(container.querySelector(`.${drawerClassNames.layer}`) as HTMLElement);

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
    const { container } = renderDrawer(true);

    expect(container.querySelector(`.${drawerClassNames.panel}`)).toHaveFocus();
  });

  it('shows the subtitle only when it is given', () => {
    const { container, rerender } = renderDrawer(true);
    expect(container.querySelector(`.${drawerClassNames.subtitle}`)).toBeNull();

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
  const { container, rerender } = renderDrawer(true);
  expect(container.querySelector(`.${drawerClassNames.layer}`)).toBeInTheDocument();

  rerender(
    <Drawer open={false} title="Организация" closeLabel="Закрыть" onClose={vi.fn()}>
      <p>Содержимое</p>
    </Drawer>,
  );

  expect(container.querySelector(`.${drawerClassNames.layer}`)).toBeNull();
});

describe('Drawer (react) — заголовок-поле, шапка с overline и подвал', () => {
  // Поле правки названия живёт внутри заголовка — `div` с ролью heading уровня 2:
  // у `h2` модель содержимого только фразовая, а поле несёт блочные узлы. Имя
  // шторки при этом — строка `title`: `aria-labelledby` на заголовок с полем брал
  // бы имя из значения поля, и шторка переименовывалась бы на каждый символ.
  it('renders the heading inside a level-2 heading div, not an h2', () => {
    const { container } = render(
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
    expect(container.querySelector('h2')).toBeNull();
  });

  it('renders the heading inside the title and names the panel by the title string', async () => {
    const { container } = render(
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
    const panel = container.querySelector(`.${drawerClassNames.panel}`);
    const field = screen.getByRole('textbox', { name: 'Название задачи' });

    expect(screen.getByRole('heading', { level: 2 })).toContainElement(field);
    expect(panel).toHaveAttribute('aria-label', 'Починить импорт CSV');
    expect(panel).not.toHaveAttribute('aria-labelledby');

    await userEvent.type(field, ' с BOM');

    expect(screen.getByRole('region', { name: 'Починить импорт CSV' })).toBe(panel);
  });

  it('keeps the visible title as the name without a heading', () => {
    const { container } = renderDrawer(true);

    expect(container.querySelector(`.${drawerClassNames.panel}`)).not.toHaveAttribute('aria-label');
  });

  // Идиома `heading={editing && <input />}`: вне правки в пропе `false`. Слота
  // нет — на экране строка `title`, и она же имя панели через видимый заголовок.
  it('falls back to the title string when the heading is false', () => {
    const { container } = render(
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
    expect(container.querySelector(`.${drawerClassNames.panel}`)).toHaveAttribute(
      'aria-labelledby',
      heading.id,
    );
  });

  // `overline={task?.key && …}` с пустым ключом: ряда нет, и шапка остаётся шапкой
  // «Организация», а не пустым рядом с одним «Закрыть» над заголовком.
  it('keeps the plain header for an empty overline', () => {
    const { container } = render(
      <Drawer open title="Организация" overline="" closeLabel="Закрыть" onClose={vi.fn()}>
        <p>Содержимое</p>
      </Drawer>,
    );
    const header = container.querySelector(`.${drawerClassNames.header}`) as HTMLElement;

    expect(header).not.toHaveClass(drawerClassNames.headerOverline);
    expect(header.querySelector(`.${drawerClassNames.overline}`)).toBeNull();
  });

  // Карточка задачи (прототип :1084–1099): «Закрыть ✕» в ряду overline у правого
  // края, заголовок под рядом на всю ширину.
  it('puts the close button into the overline row above the title', () => {
    const { container } = render(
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
    const header = container.querySelector(`.${drawerClassNames.header}`) as HTMLElement;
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
    expect(header.nextElementSibling).toBe(container.querySelector(`.${drawerClassNames.body}`));
  });

  // Шторка «Организация» (прототип :823) — без overline раскладка прежняя:
  // колонка имени и «Закрыть» справа от неё. Её потребляет профиль.
  it('keeps the close button beside the title column without an overline', () => {
    const { container } = renderDrawer(true);
    const header = container.querySelector(`.${drawerClassNames.header}`) as HTMLElement;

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
    const { container } = render(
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
    const panel = container.querySelector(`.${drawerClassNames.panel}`) as HTMLElement;
    const footer = container.querySelector(`.${drawerClassNames.actions}`) as HTMLElement;

    expect(panel.lastElementChild).toBe(footer);
    expect(container.querySelector(`.${drawerClassNames.body}`)).not.toContainElement(footer);
    // Без левой группы — ни группы, ни распорки: только кнопки.
    expect(Array.from(footer.children)).toStrictEqual([
      screen.getByRole('button', { name: 'Сохранить' }),
    ]);
  });

  // Подвал карточки задачи (прототип :1134–1138): «→ В архив» и пометка слева,
  // распорка, «Отмена» и «Сохранить» справа.
  it('lays the start group out before a spacer and the actions', () => {
    const { container } = render(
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
    const footer = container.querySelector(`.${drawerClassNames.actions}`) as HTMLElement;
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
    const { container } = render(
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
      container.querySelector(`.${drawerClassNames.actions} > .${drawerClassNames.actionsStart}`),
    ).toHaveTextContent('не сохранено');
  });

  it('renders no footer without either group', () => {
    const { container } = renderDrawer(true);

    expect(container.querySelector(`.${drawerClassNames.actions}`)).toBeNull();
  });

  // `actionsStart={dirty && <Text>…</Text>}` при чистой форме — не подвал: иначе
  // под телом висела бы пустая полоса с рамкой и полями 16/26.
  it('renders no footer for empty groups', () => {
    const { container } = render(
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

    expect(container.querySelector(`.${drawerClassNames.actions}`)).toBeNull();
  });
});

describe('Drawer (react) — закрытие по затемнению', () => {
  // Одной цели `click` недостаточно: `click` приходит на общего предка целей
  // нажатия и отпускания. Выделил текст в панели, отпустил над затемнением —
  // общим предком оказывается слой, и шторка закрылась бы вместе с правкой.
  it('keeps open when the press started inside the panel', () => {
    const onClose = vi.fn();
    const { container } = renderDrawer(true, onClose);
    const layer = container.querySelector(`.${drawerClassNames.layer}`) as HTMLElement;

    fireEvent.mouseDown(screen.getByText('Содержимое'));
    fireEvent.click(layer);

    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes when both the press and the click landed on the backdrop', () => {
    const onClose = vi.fn();
    const { container } = renderDrawer(true, onClose);
    const layer = container.querySelector(`.${drawerClassNames.layer}`) as HTMLElement;

    fireEvent.mouseDown(layer);
    fireEvent.click(layer);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Флаг обязан сбрасываться: иначе одно нажатие по затемнению разрешало бы
  // закрытие и на следующем щелчке, начатом внутри панели.
  it('does not carry the backdrop press over to the next click', () => {
    const onClose = vi.fn();
    const { container } = renderDrawer(true, onClose);
    const layer = container.querySelector(`.${drawerClassNames.layer}`) as HTMLElement;

    fireEvent.mouseDown(layer);
    fireEvent.click(layer);
    fireEvent.mouseDown(screen.getByText('Содержимое'));
    fireEvent.click(layer);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
