import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { drawerClassNames } from '../../../core';
import Select from '../../Select/Select.vue';
import Drawer from '../Drawer.vue';

const mountDrawer = (open = true) =>
  mount(Drawer, {
    props: { open, title: 'Организация', closeLabel: 'Закрыть' },
    slots: { default: () => 'Содержимое' },
    attachTo: document.body,
  });

describe('Drawer (vue)', () => {
  it('renders the panel and its content when open', () => {
    const wrapper = mountDrawer();

    expect(wrapper.find('h2').text()).toBe('Организация');
    expect(wrapper.text()).toContain('Содержимое');
  });

  // Слой `fixed` перехватывает щелчки по всей странице, поэтому закрытая шторка
  // обязана исчезать из DOM, а не прятаться стилями.
  it('renders nothing while closed', () => {
    const wrapper = mountDrawer(false);

    expect(wrapper.find(`.${drawerClassNames.layer}`).exists()).toBe(false);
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
    expect(wrapper.find(`.${drawerClassNames.layer}`).exists()).toBe(false);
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
    layer = wrapper.get(`.${drawerClassNames.layer}`).element;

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
    const panel = wrapper.get(`.${drawerClassNames.panel}`).element;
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
    expect(wrapper.find(`.${drawerClassNames.layer}`).exists()).toBe(true);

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
    const wrapper = mountDrawer();

    expect(wrapper.find('dialog').exists()).toBe(false);
    expect(wrapper.find(`.${drawerClassNames.layer}`).exists()).toBe(true);
  });

  // Шторка «Страницы» вики на 768 — диалог для скринридера (WK-03.4, AMBT-133).
  it('is a modal dialog by role', () => {
    const wrapper = mountDrawer();
    const panel = wrapper.find(`.${drawerClassNames.panel}`);

    expect(panel.attributes('role')).toBe('dialog');
    expect(panel.attributes('aria-modal')).toBe('true');
    wrapper.unmount();
  });

  it('names the panel by its heading', () => {
    const wrapper = mountDrawer();
    const panel = wrapper.find(`.${drawerClassNames.panel}`);

    expect(panel.attributes('aria-labelledby')).toBe(wrapper.find('h2').attributes('id'));
  });

  it('asks to close from the header button', async () => {
    const wrapper = mountDrawer();

    await wrapper.find(`.${drawerClassNames.close}`).trigger('click');

    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  // Нажатие И щелчок — оба на затемнении. Одного `click` недостаточно: он
  // приходит на общего предка целей нажатия и отпускания (см. группу ниже).
  it('asks to close on a backdrop press and click', async () => {
    const wrapper = mountDrawer();
    const layer = wrapper.find(`.${drawerClassNames.layer}`);

    await layer.trigger('mousedown');
    await layer.trigger('click');

    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  // Щелчок внутри панели — не по затемнению: `.self` отсекает всплывшие
  // события, иначе любая правка внутри шторки закрывала бы её.
  it('keeps open on a click inside the panel', async () => {
    const wrapper = mountDrawer();

    await wrapper.find(`.${drawerClassNames.body}`).trigger('click');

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
    const combobox = wrapper.find('[role="combobox"]');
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
    expect(wrapper.find(`.${drawerClassNames.subtitle}`).exists()).toBe(false);

    await wrapper.setProps({ subtitle: 'Организация · 12 человек' });

    expect(wrapper.find(`.${drawerClassNames.subtitle}`).text()).toBe('Организация · 12 человек');
  });

  it('renders the overline and actions slots', () => {
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Починить импорт CSV', closeLabel: 'Закрыть' },
      slots: {
        default: () => 'Описание',
        overline: () => 'DEV-14',
        actions: () => 'Сохранить',
      },
      attachTo: document.body,
    });

    expect(wrapper.text()).toContain('DEV-14');
    expect(wrapper.text()).toContain('Сохранить');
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
    const panel = wrapper.get(`.${drawerClassNames.panel}`);
    const heading = wrapper.get('[role="heading"]');

    expect(heading.element.tagName).toBe('DIV');
    expect(heading.attributes('aria-level')).toBe('2');
    expect(wrapper.find('h2').exists()).toBe(false);
    expect(heading.find('input[aria-label="Название задачи"]').exists()).toBe(true);
    expect(panel.attributes('aria-label')).toBe('Починить импорт CSV');
    expect(panel.attributes('aria-labelledby')).toBeUndefined();
    wrapper.unmount();
  });

  it('keeps the visible title as the name without a heading', () => {
    const wrapper = mountDrawer();

    expect(wrapper.get('h2').text()).toBe('Организация');
    expect(wrapper.get(`.${drawerClassNames.panel}`).attributes('aria-label')).toBeUndefined();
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
    const header = wrapper.get(`.${drawerClassNames.header}`);
    const row = wrapper.get(`.${drawerClassNames.overline}`);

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
      row.element.compareDocumentPosition(wrapper.get('h2').element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // Зазор 16 до тела держит соседний комбинатор `__header--overline + __body`:
    // встань между ними обёртка — правило молча отвалится, и зазор вернётся к 14.
    expect(header.element.nextElementSibling).toBe(
      wrapper.get(`.${drawerClassNames.body}`).element,
    );
    wrapper.unmount();
  });

  // Шторка «Организация» (прототип :823) — без overline раскладка прежняя:
  // колонка имени и «Закрыть» справа от неё. Её потребляет профиль.
  it('keeps the close button beside the title column without an overline', () => {
    const wrapper = mountDrawer();
    const header = wrapper.get(`.${drawerClassNames.header}`);

    expect(header.classes()).not.toContain(drawerClassNames.headerOverline);
    expect(wrapper.find(`.${drawerClassNames.overline}`).exists()).toBe(false);
    expect(Array.from(header.element.children)).toStrictEqual([
      wrapper.get(`.${drawerClassNames.info}`).element,
      wrapper.get(`.${drawerClassNames.close}`).element,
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
    const panel = wrapper.get(`.${drawerClassNames.panel}`).element;
    const footer = wrapper.get(`.${drawerClassNames.actions}`).element;

    expect(panel.lastElementChild).toBe(footer);
    expect(wrapper.get(`.${drawerClassNames.body}`).element.contains(footer)).toBe(false);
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
      wrapper.get(`.${drawerClassNames.actions}`).element.children,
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
      wrapper.get(`.${drawerClassNames.actions} > .${drawerClassNames.actionsStart}`).text(),
    ).toBe('не сохранено');
    wrapper.unmount();
  });

  it('renders no footer without either group', () => {
    const wrapper = mountDrawer();

    expect(wrapper.find(`.${drawerClassNames.actions}`).exists()).toBe(false);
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
    expect(wrapper.find(`.${drawerClassNames.actions}`).exists()).toBe(false);

    dirty.value = true;
    await nextTick();

    expect(wrapper.get(`.${drawerClassNames.actionsStart}`).text()).toBe('не сохранено');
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

    await wrapper.find(`.${drawerClassNames.body}`).trigger('mousedown');
    await wrapper.find(`.${drawerClassNames.layer}`).trigger('click');

    expect(wrapper.emitted('close')).toBeUndefined();
  });

  it('does not carry the backdrop press over to the next click', async () => {
    const wrapper = mountDrawer();
    const layer = wrapper.find(`.${drawerClassNames.layer}`);

    await layer.trigger('mousedown');
    await layer.trigger('click');
    await wrapper.find(`.${drawerClassNames.body}`).trigger('mousedown');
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
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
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

/** `aria-modal` держит Tab в панели по кругу (AMBT-133, ревью #111). */
describe('Drawer focus trap (vue)', () => {
  it('wraps Tab and Shift+Tab inside the panel', async () => {
    const wrapper = mount(Drawer, {
      props: { open: true, title: 'Страницы', closeLabel: 'Закрыть' },
      slots: {
        default: () => [
          h('button', { type: 'button', id: 'first-page' }, 'Первая страница'),
          h('button', { type: 'button', id: 'last-page' }, 'Последняя страница'),
        ],
      },
      attachTo: document.body,
    });
    await flushPromises();
    const panel = wrapper.get(`.${drawerClassNames.panel}`);
    const lastPage = document.getElementById('last-page') as HTMLElement;
    const close = panel.element.querySelector<HTMLElement>('button') as HTMLElement;

    lastPage.focus();
    await panel.trigger('keydown', { key: 'Tab' });
    expect(document.activeElement).toBe(close);

    await panel.trigger('keydown', { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(lastPage);
    wrapper.unmount();
  });
});
