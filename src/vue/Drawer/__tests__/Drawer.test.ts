import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { drawerClassNames } from '../../../core';
import Select from '../../Select/Select.vue';
import Drawer from '../Drawer.vue';

// Шторка переносит слой в `body` (`Teleport`, AMBT-327): её узлы не в поддереве
// `wrapper`, искать их — по документу. Поэтому и размонтирование после каждого
// кейса: забытая шторка соседа нашлась бы тем же поиском.
enableAutoUnmount(afterEach);
const page = () => new DOMWrapper(document.body);

const mountDrawer = (open = true) =>
  mount(Drawer, {
    props: { open, title: 'Организация', closeLabel: 'Закрыть' },
    slots: { default: () => 'Содержимое' },
    attachTo: document.body,
  });

describe('Drawer (vue)', () => {
  it('renders the panel and its content when open', () => {
    mountDrawer();

    expect(page().find('h2').text()).toBe('Организация');
    expect(page().text()).toContain('Содержимое');
  });

  // Слой `fixed` перехватывает щелчки по всей странице, поэтому закрытая шторка
  // обязана исчезать из DOM, а не прятаться стилями.
  it('renders nothing while closed', () => {
    mountDrawer(false);

    expect(page().find(`.${drawerClassNames.layer}`).exists()).toBe(false);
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
  it('reports that it has left the screen', async () => {
    const wrapper = mountDrawer();

    expect(wrapper.emitted('exited')).toBeUndefined();

    await wrapper.setProps({ open: false });
    // Выход стартует через `nextTick` — проверка кадров обязана читать уже
    // применённый класс выхода, иначе `animationName` вернул бы анимацию входа.
    await flushPromises();

    expect(wrapper.emitted('exited')).toHaveLength(1);
    expect(page().find(`.${drawerClassNames.layer}`).exists()).toBe(false);
  });

  /**
   * Контракт события — «панель и затемнение сняты с документа», и он
   * проверяемый: обработчик обязан не находить слой. Синхронный `emit` из
   * `finish()` заставал бы его на месте, потому что смена флага лишь планирует
   * перерисовку. React-адаптер держит тот же момент своим эффектом.
   */
  it('has already left the document when the event arrives', async () => {
    let layerAtEvent: boolean | null = null;
    // Свой узел, а не поиск по документу: соседние кейсы монтируют шторку в
    // `document.body` и не размонтируют, и `querySelector` нашёл бы чужой слой.
    let layer: Element | null = null;
    const wrapper = mount(Drawer, {
      props: {
        open: true,
        title: 'Организация',
        closeLabel: 'Закрыть',
        onExited: () => {
          layerAtEvent = layer !== null && document.contains(layer);
        },
      },
      attachTo: document.body,
    });
    layer = page().get(`.${drawerClassNames.layer}`).element;

    await wrapper.setProps({ open: false });
    await flushPromises();

    expect(layerAtEvent).toBe(false);
  });

  /**
   * Вернули `open` до того, как событие дошло до потребителя. Патча в этом
   * случае не было вовсе — Vue схлопывает `false` → `true` в одну перерисовку,
   * и панель из документа не уходила. Событие обещает обратное, поэтому его
   * быть не должно: по нему потребитель разбирает хром вокруг шторки (снимает
   * `inert` с фона, возвращает фокус), которая осталась на экране.
   *
   * Выход здесь настоящий, с кадрами: в jsdom стилей нет, и без подмены
   * `animationName` он завершался бы раньше, чем окно успевало возникнуть.
   */
  it('stays silent when it is reopened before the exit is reported', async () => {
    const wrapper = mountDrawer();
    const panel = page().get(`.${drawerClassNames.panel}`).element;
    const computedStyle = window.getComputedStyle.bind(window);
    const spy = vi
      .spyOn(window, 'getComputedStyle')
      .mockImplementation((element, pseudo) =>
        element === panel
          ? ({ animationName: 'omOvOutTool' } as CSSStyleDeclaration)
          : computedStyle(element, pseudo),
      );

    wrapper.setProps({ open: false });
    await flushPromises();

    // `finish()` отрабатывает синхронно внутри обработчика, а `open` возвращаем
    // тем же тактом — до того, как отложенное событие доберётся до потребителя.
    panel.dispatchEvent(new Event('animationend'));
    wrapper.setProps({ open: true });
    await flushPromises();

    expect(wrapper.emitted('exited')).toBeUndefined();
    expect(page().find(`.${drawerClassNames.layer}`).exists()).toBe(true);

    spy.mockRestore();
    wrapper.unmount();
  });

  // Событие про выход, а не про размонтирование: снявший шторку и без него
  // знает, что её нет, а сам снимок отменяет выход, ради которого `open` и
  // сделан пропом.
  it('stays silent when it is unmounted while open', () => {
    const wrapper = mountDrawer();

    wrapper.unmount();

    expect(wrapper.emitted('exited')).toBeUndefined();
  });

  // Закрыть уже закрытую нечего: события быть не должно, иначе потребитель
  // снимал бы `inert` на каждом перерендере родителя.
  it('stays silent when it was not on the screen', async () => {
    const wrapper = mountDrawer(false);

    await wrapper.setProps({ open: false });
    await flushPromises();

    expect(wrapper.emitted('exited')).toBeUndefined();
  });

  // НЕ `<dialog>` намеренно: правило «Esc поверх модалки второго слоя не
  // закрывает шторку» проверяется селектором `dialog:modal`.
  it('is not built on a native dialog', () => {
    mountDrawer();

    expect(page().find('dialog').exists()).toBe(false);
    expect(page().find(`.${drawerClassNames.layer}`).exists()).toBe(true);
  });

  // Шторка «Страницы» вики на 768 — диалог для скринридера (WK-03.4, AMBT-133),
  // но немодальный: фокус не запирает (ADR-013, решение 2; ADR-027).
  it('is a non-modal dialog by role', () => {
    const wrapper = mountDrawer();
    const panel = page().find(`.${drawerClassNames.panel}`);

    expect(panel.attributes('role')).toBe('dialog');
    expect(panel.attributes('aria-modal')).toBeUndefined();
    wrapper.unmount();
  });

  it('names the panel by its heading', () => {
    mountDrawer();
    const panel = page().find(`.${drawerClassNames.panel}`);

    expect(panel.attributes('aria-labelledby')).toBe(page().find('h2').attributes('id'));
  });

  it('asks to close from the header button', async () => {
    const wrapper = mountDrawer();

    await page().find(`.${drawerClassNames.close}`).trigger('click');

    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  // Нажатие И щелчок — оба на затемнении. Одного `click` недостаточно: он
  // приходит на общего предка целей нажатия и отпускания (см. группу ниже).
  it('asks to close on a backdrop press and click', async () => {
    const wrapper = mountDrawer();
    const layer = page().find(`.${drawerClassNames.layer}`);

    await layer.trigger('mousedown');
    await layer.trigger('click');

    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  // Щелчок внутри панели — не по затемнению: `.self` отсекает всплывшие
  // события, иначе любая правка внутри шторки закрывала бы её.
  it('keeps open on a click inside the panel', async () => {
    const wrapper = mountDrawer();

    await page().find(`.${drawerClassNames.body}`).trigger('click');

    expect(wrapper.emitted('close')).toBeUndefined();
  });

  it('asks to close on Escape', async () => {
    const wrapper = mountDrawer();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  // Esc, закрывший открытый список внутри шторки, шторку не закрывает: иначе
  // одно нажатие уносило бы и список, и набранную правку. Второе — закрывает.
  it('lets an open select inside take the first Escape', async () => {
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Задача', closeLabel: 'Закрыть' },
      slots: {
        default: () =>
          h(Select, {
            label: 'Колонка',
            options: [
              { value: 'todo', label: 'Бэклог' },
              { value: 'done', label: 'Готово' },
            ],
            defaultOpen: true,
          }),
      },
      attachTo: document.body,
    });
    await nextTick();
    const combobox = page().find('[role="combobox"]');
    expect(combobox.attributes('aria-expanded')).toBe('true');

    await combobox.trigger('keydown', { key: 'Escape' });
    expect(combobox.attributes('aria-expanded')).toBe('false');
    expect(wrapper.emitted('close')).toBeUndefined();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(wrapper.emitted('close')).toHaveLength(1);
    wrapper.unmount();
  });

  it('shows the subtitle only when it is given', async () => {
    const wrapper = mountDrawer();
    expect(page().find(`.${drawerClassNames.subtitle}`).exists()).toBe(false);

    await wrapper.setProps({ subtitle: 'Организация · 12 человек' });

    expect(page().find(`.${drawerClassNames.subtitle}`).text()).toBe('Организация · 12 человек');
  });

  it('renders the overline and actions slots', () => {
    mount(Drawer, {
      props: { open: true, title: 'Починить импорт CSV', closeLabel: 'Закрыть' },
      slots: {
        default: () => 'Описание',
        overline: () => 'DEV-14',
        actions: () => 'Сохранить',
      },
      attachTo: document.body,
    });

    expect(page().text()).toContain('DEV-14');
    expect(page().text()).toContain('Сохранить');
  });
});

describe('Drawer (vue) — заголовок-поле, шапка с overline и подвал', () => {
  // Поле правки названия живёт внутри заголовка — `div` с ролью heading уровня 2:
  // у `h2` модель содержимого только фразовая, а поле несёт блочные узлы. Имя
  // шторки при этом — строка `title`: `aria-labelledby` на заголовок с полем брал
  // бы имя из значения поля, и шторка переименовывалась бы на каждый символ.
  it('renders the heading inside the title and names the panel by the title string', () => {
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Починить импорт CSV', closeLabel: 'Закрыть' },
      slots: { heading: () => h('input', { 'aria-label': 'Название задачи' }) },
      attachTo: document.body,
    });
    const panel = page().get(`.${drawerClassNames.panel}`);
    const heading = page().get('[role="heading"]');

    expect(heading.element.tagName).toBe('DIV');
    expect(heading.attributes('aria-level')).toBe('2');
    expect(page().find('h2').exists()).toBe(false);
    expect(heading.find('input[aria-label="Название задачи"]').exists()).toBe(true);
    expect(panel.attributes('aria-label')).toBe('Починить импорт CSV');
    expect(panel.attributes('aria-labelledby')).toBeUndefined();
    wrapper.unmount();
  });

  it('keeps the visible title as the name without a heading', () => {
    const wrapper = mountDrawer();

    expect(page().get('h2').text()).toBe('Организация');
    expect(page().get(`.${drawerClassNames.panel}`).attributes('aria-label')).toBeUndefined();
    wrapper.unmount();
  });

  // Карточка задачи (прототип :1084–1099): «Закрыть ✕» в ряду overline у правого
  // края, заголовок под рядом на всю ширину.
  it('puts the close button into the overline row above the title', () => {
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Починить импорт CSV', closeLabel: 'Закрыть' },
      slots: { overline: () => [h('span', 'DEV-14'), h('button', { type: 'button' }, '⧉')] },
      attachTo: document.body,
    });
    const header = page().get(`.${drawerClassNames.header}`);
    const row = page().get(`.${drawerClassNames.overline}`);

    expect(header.classes()).toContain(drawerClassNames.headerOverline);
    expect(row.element.parentElement).toBe(header.element);
    // Узлы слота — прямые члены ряда, «Закрыть» последним.
    expect(Array.from(row.element.children).map((node) => node.textContent?.trim())).toStrictEqual([
      'DEV-14',
      '⧉',
      'Закрыть ✕',
    ]);
    expect(row.find('h2').exists()).toBe(false);
    expect(
      row.element.compareDocumentPosition(page().get('h2').element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // Зазор 16 до тела держит соседний комбинатор `__header--overline + __body`:
    // встань между ними обёртка — правило молча отвалится, и зазор вернётся к 14.
    expect(header.element.nextElementSibling).toBe(page().get(`.${drawerClassNames.body}`).element);
    wrapper.unmount();
  });

  // Шторка «Организация» (прототип :823) — без overline раскладка прежняя:
  // колонка имени и «Закрыть» справа от неё. Её потребляет профиль.
  it('keeps the close button beside the title column without an overline', () => {
    const wrapper = mountDrawer();
    const header = page().get(`.${drawerClassNames.header}`);

    expect(header.classes()).not.toContain(drawerClassNames.headerOverline);
    expect(page().find(`.${drawerClassNames.overline}`).exists()).toBe(false);
    expect(Array.from(header.element.children)).toStrictEqual([
      page().get(`.${drawerClassNames.info}`).element,
      page().get(`.${drawerClassNames.close}`).element,
    ]);
    wrapper.unmount();
  });

  // Подвал прибит к низу панели (решение владельца): после тела и вне его
  // прокрутки. Кнопки в обёртку с рамкой и полями прототипа (:1133) кладёт кит.
  it('wraps the actions into a footer after the scrolling body', () => {
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Задача', closeLabel: 'Закрыть' },
      slots: {
        default: () => 'Описание',
        actions: () => h('button', { type: 'button' }, 'Сохранить'),
      },
      attachTo: document.body,
    });
    const panel = page().get(`.${drawerClassNames.panel}`).element;
    const footer = page().get(`.${drawerClassNames.actions}`).element;

    expect(panel.lastElementChild).toBe(footer);
    expect(page().get(`.${drawerClassNames.body}`).element.contains(footer)).toBe(false);
    // Без левой группы — ни группы, ни распорки: только кнопки.
    expect(Array.from(footer.children).map((node) => node.textContent)).toStrictEqual([
      'Сохранить',
    ]);
    wrapper.unmount();
  });

  // Подвал карточки задачи (прототип :1134–1138): «→ В архив» и пометка слева,
  // распорка, «Отмена» и «Сохранить» справа.
  it('lays the start group out before a spacer and the actions', () => {
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Задача', closeLabel: 'Закрыть' },
      slots: {
        'actions-start': () => [
          h('button', { type: 'button' }, '→ В архив'),
          h('span', 'не сохранено'),
        ],
        actions: () => [
          h('button', { type: 'button' }, 'Отмена'),
          h('button', { type: 'button' }, 'Сохранить'),
        ],
      },
      attachTo: document.body,
    });
    const [start, spacer, ...buttons] = Array.from(
      page().get(`.${drawerClassNames.actions}`).element.children,
    );

    expect(start?.classList.contains(drawerClassNames.actionsStart)).toBe(true);
    expect(Array.from(start?.children ?? []).map((node) => node.textContent)).toStrictEqual([
      '→ В архив',
      'не сохранено',
    ]);
    expect(spacer?.classList.contains(drawerClassNames.actionsSpacer)).toBe(true);
    expect(buttons.map((node) => node.textContent)).toStrictEqual(['Отмена', 'Сохранить']);
    wrapper.unmount();
  });

  // Одна левая группа — тоже подвал: пометка не должна пропадать без кнопок.
  it('renders the footer for the start group alone', () => {
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Задача', closeLabel: 'Закрыть' },
      slots: { 'actions-start': () => h('span', 'не сохранено') },
      attachTo: document.body,
    });

    expect(
      page().get(`.${drawerClassNames.actions} > .${drawerClassNames.actionsStart}`).text(),
    ).toBe('не сохранено');
    wrapper.unmount();
  });

  it('renders no footer without either group', () => {
    const wrapper = mountDrawer();

    expect(page().find(`.${drawerClassNames.actions}`).exists()).toBe(false);
    wrapper.unmount();
  });

  // Объект слотов нереактивен: вид, закешированный по слотам первого рендера, не
  // заметил бы пометку, появившуюся позже, — подвал по условию так и не возник бы.
  it('picks up a footer slot that appears after mount', async () => {
    const dirty = ref(false);
    const Host = defineComponent({
      setup: () => () =>
        h(
          Drawer,
          { open: true, title: 'Задача', closeLabel: 'Закрыть' },
          {
            default: () => 'Описание',
            ...(dirty.value ? { 'actions-start': () => h('span', 'не сохранено') } : {}),
          },
        ),
    });
    const wrapper = mount(Host, { attachTo: document.body });
    expect(page().find(`.${drawerClassNames.actions}`).exists()).toBe(false);

    dirty.value = true;
    await nextTick();

    expect(page().get(`.${drawerClassNames.actionsStart}`).text()).toBe('не сохранено');
    wrapper.unmount();
  });
});

// Замечания ревью PR #40.
describe('Drawer (vue) — закрытие по затемнению', () => {
  // Одного `.self` недостаточно: `click` приходит на общего предка целей
  // нажатия и отпускания, и щелчок, начатый в панели и отпущенный над
  // затемнением, закрывал бы шторку вместе с набранной правкой.
  it('keeps open when the press started inside the panel', async () => {
    const wrapper = mountDrawer();

    await page().find(`.${drawerClassNames.body}`).trigger('mousedown');
    await page().find(`.${drawerClassNames.layer}`).trigger('click');

    expect(wrapper.emitted('close')).toBeUndefined();
  });

  it('does not carry the backdrop press over to the next click', async () => {
    const wrapper = mountDrawer();
    const layer = page().find(`.${drawerClassNames.layer}`);

    await layer.trigger('mousedown');
    await layer.trigger('click');
    await page().find(`.${drawerClassNames.body}`).trigger('mousedown');
    await layer.trigger('click');

    expect(wrapper.emitted('close')).toHaveLength(1);
  });
});

/**
 * Возврат фокуса после выхода (WK-03.4, AMBT-133): шторка не `<dialog>`, и
 * платформа фокус не вернёт — без кита он оставался на `body`.
 */
describe('Drawer focus return (vue)', () => {
  const Pages = defineComponent({
    props: {
      open: { type: Boolean, required: true },
      withOpener: { type: Boolean, default: true },
      onExited: { type: Function, default: undefined },
    },
    setup(props) {
      return () => [
        props.withOpener ? h('button', { type: 'button', id: 'opener' }, 'Страницы') : null,
        h('button', { type: 'button', id: 'other' }, 'Другое'),
        h(
          Drawer,
          {
            open: props.open,
            title: 'Страницы',
            closeLabel: 'Закрыть',
            onExited: () => props.onExited?.(),
          },
          { default: () => 'Дерево' },
        ),
      ];
    },
  });
  const byId = (id: string): HTMLElement | null => document.getElementById(id);

  it('returns the focus to what held it before the drawer opened', async () => {
    const wrapper = mount(Pages, { props: { open: false }, attachTo: document.body });
    byId('opener')?.focus();

    await wrapper.setProps({ open: true });
    await flushPromises();
    expect(document.activeElement?.getAttribute('role')).toBe('dialog');

    await wrapper.setProps({ open: false });
    await flushPromises();
    expect(page().find('[role="dialog"]').exists()).toBe(false);
    expect(document.activeElement).toBe(byId('opener'));
    wrapper.unmount();
  });

  it('leaves the focus the consumer moved on exit', async () => {
    const onExited = (): void => byId('other')?.focus();
    const wrapper = mount(Pages, { props: { open: false, onExited }, attachTo: document.body });
    byId('opener')?.focus();

    await wrapper.setProps({ open: true });
    await flushPromises();
    await wrapper.setProps({ open: false });
    await flushPromises();

    expect(document.activeElement).toBe(byId('other'));
    wrapper.unmount();
  });

  it('does not reach for an opener that has left the document', async () => {
    const wrapper = mount(Pages, { props: { open: false }, attachTo: document.body });
    byId('opener')?.focus();

    await wrapper.setProps({ open: true });
    await flushPromises();
    await wrapper.setProps({ withOpener: false });
    await wrapper.setProps({ open: false });
    await flushPromises();

    expect(document.activeElement).toBe(document.body);
    wrapper.unmount();
  });
});

/**
 * Шторка фокус не запирает (ADR-013, решение 2; ADR-027): Tab с последнего
 * органа управления панели уходит дальше по странице, шторка его не перехватывает.
 */
describe('Drawer focus (vue)', () => {
  it('leaves Tab on the last control to the page', async () => {
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Страницы', closeLabel: 'Закрыть' },
      slots: {
        default: () => h('button', { type: 'button', id: 'last-page' }, 'Последняя страница'),
      },
      attachTo: document.body,
    });
    await flushPromises();
    const lastPage = document.getElementById('last-page') as HTMLElement;
    lastPage.focus();

    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    lastPage.dispatchEvent(tab);

    expect(tab.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(lastPage);
    wrapper.unmount();
  });
});

/**
 * Портал (AMBT-327). Слой — `position: fixed`, но предок со стеклом
 * (`backdrop-filter: var(--bf)`) или `transform` становится для него содержащим
 * блоком (AMBT-326). В jsdom раскладки нет, поэтому проверяется место слоя в
 * документе, а Esc, фокус и атрибуты — что `Teleport` их не сломал.
 */
describe('Drawer portal (vue)', () => {
  const Glass = defineComponent({
    props: { container: { type: [String, Object], default: undefined } },
    setup(props) {
      const open = ref(false);
      const onClose = vi.fn(() => {
        open.value = false;
      });
      return () =>
        h('div', { 'data-testid': 'glass', style: { backdropFilter: 'blur(12px)' } }, [
          h('button', { type: 'button', onClick: () => (open.value = true) }, 'Уведомления'),
          h(
            Drawer,
            {
              open: open.value,
              title: 'Уведомления',
              closeLabel: 'Закрыть',
              container: props.container as string | HTMLElement | undefined,
              class: 'bell-drawer',
              'data-testid': 'bell',
              onClose,
            },
            { default: () => h('button', { type: 'button' }, 'Отметить всё') },
          ),
        ]);
    },
  });

  it('teleports the layer into document.body, outside the glass ancestor', async () => {
    const wrapper = mount(Glass, { attachTo: document.body });
    await wrapper.get('button').trigger('click');
    await flushPromises();

    const layer = document.querySelector(`.${drawerClassNames.layer}`) as HTMLElement;
    expect(layer.parentElement).toBe(document.body);
    expect(wrapper.get('[data-testid="glass"]').element.contains(layer)).toBe(false);
  });

  // Атрибуты потребителя — на слой: у `Teleport` своего узла нет.
  it('passes the consumer attributes onto the layer', async () => {
    const wrapper = mount(Glass, { attachTo: document.body });
    await wrapper.get('button').trigger('click');
    await flushPromises();

    const layer = document.querySelector('[data-testid="bell"]') as HTMLElement;
    expect(layer.classList.contains(drawerClassNames.layer)).toBe(true);
    expect(layer.classList.contains('bell-drawer')).toBe(true);
  });

  it('teleports the layer into the given container', async () => {
    const host = document.createElement('div');
    host.id = 'drawer-host';
    document.body.append(host);
    const wrapper = mount(Glass, { props: { container: '#drawer-host' }, attachTo: document.body });
    await wrapper.get('button').trigger('click');
    await flushPromises();

    expect(host.querySelector(`.${drawerClassNames.layer}`)).not.toBeNull();
    wrapper.unmount();
    host.remove();
  });

  // Цель ищется при открытии, а не при монтировании `Drawer` (ревью #143): узел,
  // появившийся позже, находится.
  it('finds a container that appeared after the drawer was mounted', async () => {
    const wrapper = mount(Glass, { props: { container: '#late-host' }, attachTo: document.body });
    const host = document.createElement('div');
    host.id = 'late-host';
    document.body.append(host);

    await wrapper.get('button').trigger('click');
    await flushPromises();

    expect(host.querySelector(`.${drawerClassNames.layer}`)).not.toBeNull();
    wrapper.unmount();
    host.remove();
  });

  it('teleports into the open modal dialog', async () => {
    const dialog = document.createElement('dialog');
    const matches = dialog.matches.bind(dialog);
    vi.spyOn(dialog, 'matches').mockImplementation((selector) =>
      selector === ':modal' ? true : matches(selector),
    );
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    const wrapper = mount(Glass, { attachTo: dialog });

    await wrapper.get('button').trigger('click');
    await flushPromises();

    expect(document.querySelector(`.${drawerClassNames.layer}`)?.parentElement).toBe(dialog);
    wrapper.unmount();
    dialog.remove();
  });

  // Ревью #143 (Cursor): модалка, открытая тем же обновлением, зовёт
  // `showModal()` позже. Цель — по строению: шторка внутри `<dialog>` встаёт в
  // него. Открытая с монтирования рисуется на месте и переезжает до кадра.
  it('teleports into the dialog it stands in, even before the dialog is modal', async () => {
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Уведомления', closeLabel: 'Закрыть' },
      attachTo: dialog,
    });
    await flushPromises();

    expect(document.querySelector(`.${drawerClassNames.layer}`)?.parentElement).toBe(dialog);
    expect(document.activeElement).toBe(document.querySelector(`.${drawerClassNames.panel}`));
    wrapper.unmount();
    dialog.remove();
  });

  it('moves a drawer open from the start into body and focuses it', async () => {
    const host = document.createElement('div');
    host.style.backdropFilter = 'blur(12px)';
    document.body.append(host);
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Уведомления', closeLabel: 'Закрыть' },
      attachTo: host,
    });
    await flushPromises();

    expect(document.querySelector(`.${drawerClassNames.layer}`)?.parentElement).toBe(document.body);
    expect(document.activeElement).toBe(document.querySelector(`.${drawerClassNames.panel}`));
    wrapper.unmount();
    host.remove();
  });

  it('keeps focus, Escape and the focus return through the portal', async () => {
    const wrapper = mount(Glass, { attachTo: document.body });
    const opener = wrapper.get('button').element as HTMLButtonElement;
    opener.focus();
    await wrapper.get('button').trigger('click');
    await flushPromises();

    const panel = document.querySelector(`.${drawerClassNames.panel}`) as HTMLElement;
    expect(document.activeElement).toBe(panel);
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.hasAttribute('aria-modal')).toBe(false);

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await flushPromises();

    expect(document.querySelector(`.${drawerClassNames.layer}`)).toBeNull();
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(opener);
    });
  });
});
