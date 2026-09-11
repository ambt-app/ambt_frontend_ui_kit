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
