import userEvent from '@testing-library/user-event';
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, type PropType, ref } from 'vue';
import {
  actionSheetClassNames,
  popoverClassNames,
  SHEET_MEDIA_QUERY,
  selectClassNames,
  sheetClassNames,
} from '../../../core';
import Drawer from '../../Drawer/Drawer.vue';
import Select from '../../Select/Select.vue';
import Popover from '../Popover.vue';

// Шторка переносит слой в `body` (`Teleport`, AMBT-327): её содержимое не в
// поддереве `wrapper`, искать его — по документу.
const drawerPage = () => new DOMWrapper(document.body);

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

const panelOf = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`.${popoverClassNames.panel}`);

const mountPopover = async (anchor: HTMLElement | null, open = true) => {
  const wrapper = mount(Popover, {
    props: { open, anchor, width: 280, label: 'Выбор доски' },
    slots: { default: () => h('button', { type: 'button' }, 'Бэклог') },
    attachTo: document.body,
  });
  await flushPromises();
  return wrapper;
};

/**
 * Поповер внутри шторки, как в карточке задачи: якорь — плашка в теле шторки,
 * открытие — щелчком по ней, закрытие — потребителем по просьбе поповера.
 */
const InDrawer = defineComponent({
  props: {
    onDrawerClose: { type: Function as PropType<() => void>, required: true },
    onPopoverClose: { type: Function as PropType<(reason: string) => void>, required: true },
  },
  setup(props) {
    const anchor = ref<HTMLElement | null>(null);
    return () =>
      h(
        Drawer,
        { open: true, title: 'Задача', closeLabel: 'Закрыть', onClose: props.onDrawerClose },
        {
          default: () => [
            h(
              'button',
              {
                type: 'button',
                onClick: (event: MouseEvent) => {
                  anchor.value = event.currentTarget as HTMLElement;
                },
              },
              'Доска',
            ),
            h(
              Popover,
              {
                open: anchor.value !== null,
                anchor: anchor.value,
                width: 280,
                label: 'Выбор доски',
                onClose: (reason: string) => {
                  props.onPopoverClose(reason);
                  anchor.value = null;
                },
              },
              { default: () => h('button', { type: 'button' }, 'Бэклог') },
            ),
          ],
        },
      );
  },
});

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
const InDrawerWithFooter = defineComponent({
  setup() {
    const anchor = ref<HTMLElement | null>(null);
    return () =>
      h(
        Drawer,
        { open: true, title: 'Задача', closeLabel: 'Закрыть', onClose: () => {} },
        {
          default: () => [
            h(
              'button',
              {
                type: 'button',
                onClick: (event: MouseEvent) => {
                  anchor.value = event.currentTarget as HTMLElement;
                },
              },
              'Исполнитель',
            ),
            h(
              Popover,
              {
                open: anchor.value !== null,
                anchor: anchor.value,
                width: 280,
                label: 'Выбор исполнителя',
                onClose: () => {
                  anchor.value = null;
                },
              },
              {
                default: () => [
                  h('input', { 'aria-label': 'Поиск участника' }),
                  h('button', { type: 'button' }, 'Аня'),
                  h('button', { type: 'button' }, 'Борис'),
                ],
              },
            ),
          ],
          'actions-start': () => h('a', { href: '#archive' }, '→ В архив'),
          actions: () => h('button', { type: 'button' }, 'Сохранить'),
        },
      );
  },
});

/** Открытый поповер исполнителя в шторке с подвалом. */
const openAssignee = async () => {
  const wrapper = mount(InDrawerWithFooter, { attachTo: document.body });
  const plaque = drawerPage()
    .findAll('button')
    .find((button) => button.text() === 'Исполнитель');
  await plaque?.trigger('click');
  await flushPromises();
  const panel = panelOf() as HTMLElement;
  const query = <T extends HTMLElement>(selector: string): T =>
    panel.querySelector<T>(selector) as T;
  return {
    wrapper,
    panel,
    search: query<HTMLInputElement>('input'),
    middle: query<HTMLButtonElement>('button'),
    last: Array.from(panel.querySelectorAll('button')).at(-1) as HTMLButtonElement,
    archive: document.querySelector('a[href="#archive"]') as HTMLAnchorElement,
  };
};

// Каждый смонтированный поповер держит запасной слушатель Esc на `<html>`; не
// сними его — и Esc следующего теста первым перехватил бы поповер предыдущего.
enableAutoUnmount(afterEach);

describe('Popover (vue)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('renders a labelled dialog into the body', async () => {
    await mountPopover(makeAnchor());

    const panel = panelOf();
    expect(panel?.getAttribute('role')).toBe('dialog');
    expect(panel?.getAttribute('aria-label')).toBe('Выбор доски');
    expect(layerOf()?.parentElement).toBe(document.body);
  });

  // Слой `fixed` перехватывает щелчки по всему экрану, поэтому закрытый поповер
  // обязан исчезать из DOM, а не прятаться стилями.
  it('renders nothing while closed', async () => {
    await mountPopover(makeAnchor(), false);

    expect(layerOf()).toBeNull();
  });

  it('renders nothing without an anchor to stand at', async () => {
    await mountPopover(null);

    expect(layerOf()).toBeNull();
  });

  // Портал в `body` из модалки не виден и не кликается: верхний слой у неё.
  it('stays inside the dialog that holds the anchor', async () => {
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    await mountPopover(makeAnchor(dialog));

    expect(layerOf()?.parentElement).toBe(dialog);
  });

  // Прототип :2628–2629: левый край по якорю, сверху — `r.bottom + 6`.
  it('places the panel 6px below the measured anchor', async () => {
    await mountPopover(makeAnchor());
    const panel = panelOf() as HTMLElement;

    expect(panel.style.left).toBe('300px');
    expect(panel.style.top).toBe('146px');
    expect(panel.style.width).toBe('280px');
    // jsdom: окно 768 в высоту; 768 − 140 − 6 − 12.
    expect(panel.style.maxHeight).toBe('610px');
  });

  it('re-plans the panel on window resize', async () => {
    const anchor = makeAnchor();
    await mountPopover(anchor);
    anchor.getBoundingClientRect = () =>
      ({ top: 200, bottom: 240, left: 320, right: 440, width: 120, height: 40 }) as DOMRect;

    window.dispatchEvent(new Event('resize'));
    await flushPromises();

    expect(panelOf()?.style.top).toBe('246px');
  });

  // Поднимается слой целиком: перехватчик обязан лечь поверх всего под ним.
  it('raises the layer, not the panel, into the top layer', async () => {
    const showPopover = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'showPopover', {
      configurable: true,
      value: showPopover,
    });
    try {
      await mountPopover(makeAnchor());

      expect(layerOf()?.getAttribute('popover')).toBe('manual');
      expect(panelOf()?.hasAttribute('popover')).toBe(false);
      expect(showPopover).toHaveBeenCalledTimes(1);
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
    }
  });

  // Esc помечается обработанным: на `defaultPrevented` смотрит шторка (1674fde).
  it('asks to close on Escape and marks the key handled', async () => {
    const wrapper = await mountPopover(makeAnchor());
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

    panelOf()?.dispatchEvent(event);

    expect(wrapper.emitted('close')).toEqual([['escape']]);
    expect(event.defaultPrevented).toBe(true);
  });

  // Слушатель шторки висит на документе с setup; поповер ловит Esc на своём
  // слое, до документа, и первое нажатие уносит только его. Второе — шторку.
  it('takes the first Escape inside a Drawer', async () => {
    const onDrawerClose = vi.fn();
    const onPopoverClose = vi.fn();
    const wrapper = mount(InDrawer, {
      props: { onDrawerClose, onPopoverClose },
      attachTo: document.body,
    });
    const plaque = drawerPage()
      .findAll('button')
      .find((button) => button.text() === 'Доска');
    await plaque?.trigger('click');
    await flushPromises();
    expect(panelOf()).not.toBeNull();

    panelOf()?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await flushPromises();
    expect(onPopoverClose).toHaveBeenCalledWith('escape');
    expect(panelOf()).toBeNull();
    expect(onDrawerClose).not.toHaveBeenCalled();

    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    expect(onDrawerClose).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('asks to close on a click that starts and ends on the layer', async () => {
    const wrapper = await mountPopover(makeAnchor());
    const layer = layerOf() as HTMLElement;

    layer.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    layer.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(wrapper.emitted('close')).toEqual([['outside']]);
  });

  // Щелчок проглатывается: слой держится до `click`. Закрой он по нажатию —
  // `click` от пальца достался бы тому, что под ним (соседней плашке).
  it('keeps the layer through the press so the click lands on it', async () => {
    const wrapper = await mountPopover(makeAnchor());
    const layer = layerOf() as HTMLElement;

    layer.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await flushPromises();

    expect(wrapper.emitted('close')).toBeUndefined();
    expect(layerOf()).toBe(layer);
  });

  // Перехватчик не фокусируем: не отмени нажатие — фокус упал бы в `body`, а
  // круг табуляции ловит нажатия только изнутри слоя, и Tab оттуда ушёл бы на
  // страницу под открытым поповером. Нажатие в панели платформе не мешаем.
  it('cancels the press on the interceptor so the focus stays in the panel', async () => {
    await mountPopover(makeAnchor());
    const press = (target: HTMLElement): boolean =>
      target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));

    expect(press(layerOf() as HTMLElement)).toBe(false);
    expect(press(panelOf()?.querySelector('button') as HTMLElement)).toBe(true);
  });

  // Выделение в поиске, отпущенное над перехватчиком: `click` приходит на
  // общего предка — слой, — но нажатие было в панели.
  it('ignores a click that started inside the panel', async () => {
    const wrapper = await mountPopover(makeAnchor());
    const option = panelOf()?.querySelector('button') as HTMLElement;

    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    layerOf()?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    option.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(wrapper.emitted('close')).toBeUndefined();
  });

  // Фокус — на саму панель: у первого органа при программном фокусе
  // загоралось бы кольцо (правило шторки, поправка 5 к K1).
  it('moves the focus onto the panel by default', async () => {
    await mountPopover(makeAnchor());

    expect(document.activeElement).toBe(panelOf());
  });

  // Шаблонный ref потребителя приходит пропом уже после рендера слота — фокус
  // ставится после замера, к этому моменту проп на месте.
  it('moves the focus to initialFocus when given', async () => {
    const anchor = makeAnchor();
    const WithSearch = defineComponent({
      setup() {
        const search = ref<HTMLInputElement | null>(null);
        return () =>
          h(
            Popover,
            { open: true, anchor, width: 280, label: 'Выбор доски', initialFocus: search.value },
            { default: () => h('input', { ref: search, 'aria-label': 'Поиск' }) },
          );
      },
    });
    mount(WithSearch, { attachTo: document.body });
    await flushPromises();

    expect(document.activeElement).toBe(document.querySelector('[aria-label="Поиск"]'));
  });

  // Дефект ревью: Tab с последнего органа управления в панели уводил фокус на
  // страницу под перехватчиком — до ссылки «→ В архив» в подвале шторки.
  it('keeps Tab from the last control inside the panel', async () => {
    const user = userEvent.setup();
    const { panel, search, last, archive } = await openAssignee();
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
    const { panel, search, last } = await openAssignee();
    search.focus();

    await user.tab({ shift: true });

    expect(document.activeElement).toBe(last);
    expect(panel.contains(document.activeElement)).toBe(true);
  });

  // Так поповер и открывается — фокус на самой панели. Назад отсюда платформа
  // ушла бы на органы управления шторки за спиной поповера.
  it('keeps Shift+Tab from the freshly opened panel inside it', async () => {
    const user = userEvent.setup();
    const { panel, last } = await openAssignee();
    expect(document.activeElement).toBe(panel);

    await user.tab({ shift: true });

    expect(document.activeElement).toBe(last);
  });

  // Круг замыкается только на краях: внутри порядок табуляции платформенный, и
  // вложенные виджеты со своей раскладкой фокуса работают как без поповера.
  it('leaves a step inside the panel to the platform', async () => {
    const user = userEvent.setup();
    const { search, middle } = await openAssignee();
    search.focus();

    await user.tab();

    expect(document.activeElement).toBe(middle);
  });

  // Поповер над поповером: телепорт всплывает по DOM, и до слоя внешнего
  // нажатие не доходит вовсе. В React дерево компонентов приводит его туда, и
  // там его отсекает круг — проверка одна на оба адаптера, чтобы расхождение
  // не завелось молча.
  it('leaves a Tab from a nested popover to that popover', async () => {
    const user = userEvent.setup();
    const outerAnchor = makeAnchor();
    const Nested = defineComponent({
      setup() {
        const inner = ref<HTMLElement | null>(null);
        return () =>
          h(
            Popover,
            { open: true, anchor: outerAnchor, width: 280, label: 'Внешний' },
            {
              default: () => [
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: (event: MouseEvent) => {
                      inner.value = event.currentTarget as HTMLElement;
                    },
                  },
                  'Открыть вложенный',
                ),
                h('button', { type: 'button' }, 'Хвост внешнего'),
                h(
                  Popover,
                  {
                    open: inner.value !== null,
                    anchor: inner.value,
                    width: 200,
                    label: 'Вложенный',
                  },
                  {
                    default: () => [
                      h('button', { type: 'button' }, 'Первый'),
                      h('button', { type: 'button' }, 'Средний'),
                    ],
                  },
                ),
              ],
            },
          );
      },
    });
    // Панель уехала телепортом: ищем по документу, а не по обёртке.
    const named = (text: string): HTMLButtonElement =>
      Array.from(document.querySelectorAll('button')).find(
        (button) => button.textContent === text,
      ) as HTMLButtonElement;
    mount(Nested, { attachTo: document.body });
    await flushPromises();
    named('Открыть вложенный').click();
    await flushPromises();
    named('Средний').focus();

    await user.tab({ shift: true });

    expect(document.activeElement).toBe(named('Первый'));
  });

  // В поповере одни надписи: уходить фокусу некуда, он остаётся на панели.
  it('keeps the focus on a panel with nothing tabbable inside', async () => {
    const user = userEvent.setup();
    mount(Popover, {
      props: { open: true, anchor: makeAnchor(), width: 300, label: 'Срок' },
      slots: { default: () => h('span', 'Календарь') },
      attachTo: document.body,
    });
    await flushPromises();
    const panel = panelOf();
    expect(document.activeElement).toBe(panel);

    await user.tab();

    expect(document.activeElement).toBe(panel);
  });

  // Штатная пара кита (прототип :1146–1157): в модальной панели Esc —
  // единственный выход, и встроенный список не вправе его съесть. Своего
  // закрытия у списка на месте нет, а без подписки на `update:open` он и
  // наружу ничего не сообщает — помеченное впустую нажатие заперло бы
  // клавиатуру в панели.
  it('closes on Escape over an embedded select with nothing wired to it', async () => {
    const user = userEvent.setup();
    const wrapper = mount(Popover, {
      props: { open: true, anchor: makeAnchor(), width: 280, label: 'Исполнитель' },
      slots: {
        default: () =>
          h(Select, {
            embedded: true,
            'aria-label': 'Исполнитель',
            options: [{ value: 'anya', label: 'Аня' }],
          }),
      },
      attachTo: document.body,
    });
    await flushPromises();
    (document.querySelector('[role="combobox"]') as HTMLElement).focus();

    await user.keyboard('{Escape}');

    expect(wrapper.emitted('close')).toEqual([['escape']]);
  });

  // Модальность объявлена: перехватчик не пускает мышь, круг табуляции — Tab.
  it('announces the panel as a modal dialog', async () => {
    await mountPopover(makeAnchor());

    expect(panelOf()?.getAttribute('aria-modal')).toBe('true');
  });

  it('returns the focus to the anchor on close', async () => {
    const anchor = makeAnchor();
    anchor.focus();
    const wrapper = await mountPopover(anchor);
    expect(document.activeElement).toBe(panelOf());

    await wrapper.setProps({ open: false });
    await flushPromises();

    expect(document.activeElement).toBe(anchor);
  });

  // Потребитель, который рисует поповер условно, закрывает его размонтированием.
  it('returns the focus to the anchor when unmounted open', async () => {
    const anchor = makeAnchor();
    const wrapper = await mountPopover(anchor);
    expect(document.activeElement).toBe(panelOf());

    wrapper.unmount();
    await flushPromises();

    expect(document.activeElement).toBe(anchor);
  });

  it('leaves the focus where the consumer moved it before closing', async () => {
    const anchor = makeAnchor();
    const other = document.createElement('input');
    document.body.append(other);
    const wrapper = await mountPopover(anchor);
    other.focus();

    await wrapper.setProps({ open: false });
    await flushPromises();

    expect(document.activeElement).toBe(other);
  });

  it('passes class and attributes to the panel', async () => {
    mount(Popover, {
      props: { open: true, anchor: makeAnchor(), width: 300, label: 'Срок' },
      attrs: { class: 'task-pop', 'data-kind': 'due' },
      slots: { default: () => h('span', 'Календарь') },
      attachTo: document.body,
    });
    await flushPromises();
    const panel = panelOf() as HTMLElement;

    expect(panel.classList.contains('task-pop')).toBe(true);
    expect(panel.getAttribute('data-kind')).toBe('due');
    expect(layerOf()?.classList.contains('task-pop')).toBe(false);
  });

  // Щелчок мимо проглатывается целиком. К предку по дереву компонентов
  // телепорт его и так не пускает; документ не должен видеть тоже — так же, как
  // в React, где остановка всплытия по дереву гасит и нативное событие.
  it.each(['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click'])(
    'keeps %s on the layer from its parent and the document',
    async (type) => {
      const onParent = vi.fn();
      const onDocument = vi.fn();
      document.addEventListener(type, onDocument);
      try {
        const anchor = makeAnchor();
        const Parent = defineComponent({
          setup: () => () =>
            h(
              'div',
              {
                onPointerdown: onParent,
                onPointerup: onParent,
                onMousedown: onParent,
                onMouseup: onParent,
                onClick: onParent,
              },
              [
                h(
                  Popover,
                  { open: true, anchor, width: 280, label: 'Выбор доски' },
                  { default: () => h('button', { type: 'button' }, 'Бэклог') },
                ),
              ],
            ),
        });
        mount(Parent, { attachTo: document.body });
        await flushPromises();

        layerOf()?.dispatchEvent(new MouseEvent(type, { bubbles: true }));

        expect(onParent).not.toHaveBeenCalled();
        expect(onDocument).not.toHaveBeenCalled();
      } finally {
        document.removeEventListener(type, onDocument);
      }
    },
  );

  // Останавливается только своё: щелчок в панели идёт обычным путём.
  it('lets a click inside the panel through', async () => {
    const onDocument = vi.fn();
    document.addEventListener('click', onDocument);
    try {
      await mountPopover(makeAnchor());

      panelOf()
        ?.querySelector('button')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));

      expect(onDocument).toHaveBeenCalledTimes(1);
    } finally {
      document.removeEventListener('click', onDocument);
    }
  });

  // Внутренний обработчик идёт первым: список, вложенный поповер, поле со своим
  // Esc закрывают своё и зовут preventDefault — поповер нажатие пропускает.
  it('leaves Escape to a handler inside the panel that took it', async () => {
    const wrapper = mount(Popover, {
      props: { open: true, anchor: makeAnchor(), width: 280, label: 'Выбор доски' },
      slots: {
        default: () =>
          h('input', {
            'aria-label': 'Поиск',
            onKeydown: (event: KeyboardEvent) => {
              if (event.key === 'Escape') {
                event.preventDefault();
              }
            },
          }),
      },
      attachTo: document.body,
    });
    await flushPromises();

    document
      .querySelector('[aria-label="Поиск"]')
      ?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );

    expect(wrapper.emitted('close')).toBeUndefined();
  });

  // Фокус упал в `body` (нажатие на перехватчик без click, Tab из панели) —
  // Esc всё равно закрывает поповер.
  it('asks to close on Escape that comes from outside the panel', async () => {
    const wrapper = await mountPopover(makeAnchor());
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

    document.body.dispatchEvent(event);

    expect(wrapper.emitted('close')).toEqual([['escape']]);
    expect(event.defaultPrevented).toBe(true);
  });

  // Открытый список `Select` ловит Esc на документе в захвате и открывается
  // ПОЗЖЕ поповера: его нажатие — его, и весь поповер закрываться не должен.
  it('leaves Escape to a document capture listener that took it', async () => {
    const wrapper = await mountPopover(makeAnchor());
    const takeEscape = (event: KeyboardEvent): void => event.preventDefault();
    document.addEventListener('keydown', takeEscape, true);
    try {
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );

      expect(wrapper.emitted('close')).toBeUndefined();
    } finally {
      document.removeEventListener('keydown', takeEscape, true);
    }
  });

  // Гард навигации поверх: Esc его. Перехвати его поповер — платформа не
  // отменила бы модалку с первого нажатия. jsdom `:modal` не знает.
  it('leaves Escape to a modal dialog opened over it', async () => {
    const wrapper = await mountPopover(makeAnchor());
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
      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });

      guard.dispatchEvent(event);

      expect(wrapper.emitted('close')).toBeUndefined();
      expect(event.defaultPrevented).toBe(false);
    } finally {
      modals.mockRestore();
    }
  });

  // Фокус ушёл из панели в `body`, а под поповером шторка: первый Esc всё равно
  // поповера — его слушатель стоит раньше документного слушателя шторки.
  it('takes an Escape from outside the panel before the Drawer does', async () => {
    const onDrawerClose = vi.fn();
    const onPopoverClose = vi.fn();
    mount(InDrawer, {
      props: { onDrawerClose, onPopoverClose },
      attachTo: document.body,
    });
    const plaque = drawerPage()
      .findAll('button')
      .find((button) => button.text() === 'Доска');
    await plaque?.trigger('click');
    await flushPromises();
    (document.activeElement as HTMLElement).blur();

    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );

    expect(onPopoverClose).toHaveBeenCalledWith('escape');
    expect(onDrawerClose).not.toHaveBeenCalled();
  });

  it('stops listening for Escape once closed', async () => {
    const wrapper = await mountPopover(makeAnchor());
    await wrapper.setProps({ open: false });
    await flushPromises();

    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );

    expect(wrapper.emitted('close')).toBeUndefined();
  });

  // После закрытия ресайз ничего не пересчитывает: слушатель снят с панелью.
  it('drops its resize listener once closed', async () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    try {
      const wrapper = await mountPopover(makeAnchor());
      await wrapper.setProps({ open: false });
      await flushPromises();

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
  it('keeps the focus inside the panel when the anchor changes', async () => {
    const second = makeAnchor();
    second.getBoundingClientRect = () =>
      ({ top: 200, bottom: 240, left: 320, right: 440, width: 120, height: 40 }) as DOMRect;
    const wrapper = await mountPopover(makeAnchor());
    const option = panelOf()?.querySelector('button') as HTMLElement;
    option.focus();

    await wrapper.setProps({ anchor: second });
    await flushPromises();

    expect(panelOf()?.style.top).toBe('246px');
    expect(document.activeElement).toBe(option);
  });
});

/**
 * `max-width: 767px` с подпиской: ширину окна можно перевести через 768 на ходу.
 * Заглушка из `test/setup.ts` отвечает «широко» на любой запрос, поэтому `auto`
 * без этой подмены всегда рисует панель.
 */
const installSheetMedia = (initial: boolean): { set: (matches: boolean) => Promise<void> } => {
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
    set: async (matches) => {
      current = matches;
      for (const listener of listeners) {
        listener();
      }
      await flushPromises();
    },
  };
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

/**
 * Лист снизу на узком экране (ADR-058). Вид задан явно (`presentation="sheet"`):
 * заглушка `matchMedia` в `test/setup.ts` отвечает «широко», и `auto` в тестах
 * рисует панель — кроме тех, что подменяют её сами. Модальность, круг Tab, Esc
 * и щелчок мимо — те же, что у панели.
 */
describe('Popover sheet (vue)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  const dialogOf = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="dialog"]');
  const backdropOf = (): HTMLElement | null =>
    document.querySelector<HTMLElement>(`.${sheetClassNames.backdrop}`);

  const mountSheet = async (content: () => ReturnType<typeof h> | ReturnType<typeof h>[]) => {
    const wrapper = mount(Popover, {
      props: {
        open: true,
        anchor: makeAnchor(),
        width: 280,
        label: 'Выбор доски',
        presentation: 'sheet' as const,
      },
      slots: { default: content },
      attachTo: document.body,
    });
    await flushPromises();
    return wrapper;
  };

  /** Поиск и два пункта: круг табуляции есть на чём проверить. */
  const assigneeRows = () => [
    h('input', { 'aria-label': 'Поиск участника' }),
    h('button', { type: 'button' }, 'Аня'),
    h('button', { type: 'button' }, 'Борис'),
  ];

  /** Поповер со строкой поиска в `initialFocus` — шаблонный ref потребителя. */
  const WithSearch = defineComponent({
    props: {
      anchor: { type: Object as PropType<HTMLElement>, required: true },
      presentation: { type: String as PropType<'auto' | 'panel' | 'sheet'>, default: 'sheet' },
    },
    setup(props) {
      const search = ref<HTMLInputElement | null>(null);
      return () =>
        h(
          Popover,
          {
            open: true,
            anchor: props.anchor,
            width: 280,
            label: 'Выбор исполнителя',
            presentation: props.presentation,
            initialFocus: search.value,
          },
          { default: () => h('input', { ref: search, 'aria-label': 'Поиск' }) },
        );
    },
  });
  const searchOf = (): HTMLInputElement | null =>
    document.querySelector<HTMLInputElement>('[aria-label="Поиск"]');

  it('renders a titled sheet over a backdrop instead of the panel', async () => {
    await mountSheet(() => h('button', { type: 'button' }, 'Бэклог'));

    const layer = layerOf() as HTMLElement;
    expect(layer.className.split(' ')).toEqual([
      popoverClassNames.layer,
      sheetClassNames.layer,
      popoverClassNames.layerSheet,
    ]);
    expect(layer.parentElement).toBe(document.body);
    expect(panelOf()).toBeNull();

    // Затемнение — под поверхностью, в том же слое, и скринридеру не видно.
    const backdrop = backdropOf() as HTMLElement;
    expect(backdrop.parentElement).toBe(layer);
    expect(backdrop.nextElementSibling).toBe(dialogOf());
    expect(backdrop.getAttribute('aria-hidden')).toBe('true');

    // Поверхность и оформление `ActionSheet` — на самой панели.
    const dialog = dialogOf() as HTMLElement;
    expect(dialog.classList.contains(sheetClassNames.surface)).toBe(true);
    expect(dialog.classList.contains(sheetClassNames.surfacePinned)).toBe(true);
    expect(dialog.classList.contains(actionSheetClassNames.root)).toBe(true);
    expect(dialog.classList.contains(popoverClassNames.sheet)).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-label')).toBe('Выбор доски');
    expect(dialog.getAttribute('tabindex')).toBe('-1');

    // Ручка, заголовок и колонка содержимого — прямые дети панели, по порядку:
    // обёртка содержимого стоит последней, как единственный ребёнок панели.
    const [grabber, title, exit, content] = Array.from(dialog.children) as HTMLElement[];
    expect(dialog.children).toHaveLength(4);
    expect(grabber?.classList.contains(actionSheetClassNames.grabber)).toBe(true);
    // Ручка — кнопка положения с подписью действия (L3-24g), лист свёрнут.
    expect(grabber?.tagName).toBe('BUTTON');
    expect(grabber?.getAttribute('aria-expanded')).toBe('false');
    expect(grabber).toHaveAccessibleName('Expand');
    expect(dialog.classList.contains(sheetClassNames.surfaceCollapsed)).toBe(true);
    expect(grabber?.querySelector(`.${actionSheetClassNames.handle}`)).not.toBeNull();
    // Заголовок — та же подпись, что у диалога: видна глазу, скринридеру не дублируется.
    expect(title?.classList.contains(actionSheetClassNames.title)).toBe(true);
    expect(title?.textContent?.trim()).toBe('Выбор доски');
    expect(title?.getAttribute('aria-hidden')).toBe('true');
    // Подписанный выход (K-09) — сразу после заголовка, перед содержимым.
    expect(exit?.classList.contains(sheetClassNames.exit)).toBe(true);
    expect(exit?.getAttribute('aria-label')).toBe('Close');
    expect(content?.className).toBe(sheetClassNames.content);
    expect(content?.textContent?.trim()).toBe('Бэклог');
  });

  // Лист «Страницы» вики открывается шапкой пространства (WK-03.5): видимого
  // заголовка нет, имя диалога остаётся (AMBT-131).
  it.each([
    [false, null],
    ['Доски · Разработка', 'Доски · Разработка'],
  ] as const)(
    'shows the sheet title %s as %s and keeps the dialog name',
    async (sheetTitle, text) => {
      mount(Popover, {
        props: {
          open: true,
          anchor: makeAnchor(),
          width: 280,
          label: 'Выбор доски',
          presentation: 'sheet' as const,
          sheetTitle,
        },
        slots: { default: () => h('button', { type: 'button' }, 'Бэклог') },
        attachTo: document.body,
      });
      await flushPromises();

      const dialog = dialogOf() as HTMLElement;
      const title = dialog.querySelector<HTMLElement>(`.${actionSheetClassNames.title}`);
      expect(title?.textContent?.trim() ?? null).toBe(text);
      expect(dialog.getAttribute('aria-label')).toBe('Выбор доски');
    },
  );

  // Лист прижат к низу экрана: ни координат, ни ширины, ни `visibility: hidden`.
  it('leaves no coordinates on the sheet, on resize too', async () => {
    await mountSheet(() => h('button', { type: 'button' }, 'Бэклог'));
    expect(dialogOf()?.getAttribute('style')).toBeNull();

    window.dispatchEvent(new Event('resize'));
    await flushPromises();

    expect(dialogOf()?.getAttribute('style')).toBeNull();
  });

  // Затемнение лежит поверх перехватчика во весь экран: нажатие на него — то же
  // «мимо панели». Отменено (фокус не падает в `body`), до документа не идёт.
  it('asks to close with outside on a click on the backdrop', async () => {
    const onDocumentPress = vi.fn();
    document.addEventListener('mousedown', onDocumentPress);
    try {
      const wrapper = await mountSheet(() => h('button', { type: 'button' }, 'Бэклог'));
      const backdrop = backdropOf() as HTMLElement;

      const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      backdrop.dispatchEvent(press);
      expect(press.defaultPrevented).toBe(true);
      expect(onDocumentPress).not.toHaveBeenCalled();
      expect(wrapper.emitted('close')).toBeUndefined();

      backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(wrapper.emitted('close')).toEqual([['outside']]);
    } finally {
      document.removeEventListener('mousedown', onDocumentPress);
    }
  });

  // Выделение в поиске, отпущенное над затемнением: нажатие было в листе.
  it('ignores a click on the backdrop that started inside the sheet', async () => {
    const wrapper = await mountSheet(() => h('button', { type: 'button' }, 'Бэклог'));
    const option = dialogOf()?.querySelector('button') as HTMLElement;

    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    backdropOf()?.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(wrapper.emitted('close')).toBeUndefined();
  });

  // Шапка листа — часть панели: нажатие на ручку или заголовок не «мимо».
  it('keeps a press on the sheet header inside', async () => {
    const wrapper = await mountSheet(() => h('button', { type: 'button' }, 'Бэклог'));
    const title = dialogOf()?.querySelector(`.${actionSheetClassNames.title}`) as HTMLElement;

    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    title.dispatchEvent(press);
    title.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(press.defaultPrevented).toBe(false);
    expect(wrapper.emitted('close')).toBeUndefined();
  });

  it('asks to close on Escape and marks the key handled', async () => {
    const wrapper = await mountSheet(() => h('button', { type: 'button' }, 'Бэклог'));
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

    dialogOf()?.dispatchEvent(event);

    expect(wrapper.emitted('close')).toEqual([['escape']]);
    expect(event.defaultPrevented).toBe(true);
  });

  it('keeps Tab and Shift+Tab inside the sheet', async () => {
    const user = userEvent.setup();
    await mountSheet(assigneeRows);
    const dialog = dialogOf() as HTMLElement;
    const search = dialog.querySelector('input') as HTMLInputElement;
    const last = Array.from(dialog.querySelectorAll('button')).at(-1) as HTMLButtonElement;

    const handle = dialog.querySelector(`.${sheetClassNames.grabber}`) as HTMLButtonElement;
    const exit = dialog.querySelector(`.${sheetClassNames.exit}`) as HTMLButtonElement;

    // Круг Tab в листе начинается с ручки положения (L3-24g), за ней — выход (K-09).
    last.focus();
    await user.tab();
    expect(document.activeElement).toBe(handle);
    await user.tab();
    expect(document.activeElement).toBe(exit);
    await user.tab();
    expect(document.activeElement).toBe(search);

    await user.tab({ shift: true });
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(last);
  });

  // Лист виден сразу — фокус не ждёт плана, которого у листа не бывает.
  it('moves the focus onto the sheet by default', async () => {
    await mountSheet(() => h('button', { type: 'button' }, 'Бэклог'));

    expect(document.activeElement).toBe(dialogOf());
  });

  it('moves the focus to initialFocus in the sheet', async () => {
    mount(WithSearch, { props: { anchor: makeAnchor() }, attachTo: document.body });
    await flushPromises();

    expect(searchOf()).not.toBeNull();
    expect(document.activeElement).toBe(searchOf());
  });

  it('returns the focus to the anchor on close', async () => {
    const anchor = makeAnchor();
    const wrapper = mount(Popover, {
      props: {
        open: true,
        anchor,
        width: 280,
        label: 'Выбор доски',
        presentation: 'sheet' as const,
      },
      slots: { default: () => h('button', { type: 'button' }, 'Бэклог') },
      attachTo: document.body,
    });
    await flushPromises();
    expect(document.activeElement).toBe(dialogOf());

    await wrapper.setProps({ open: false });
    await flushPromises();

    expect(document.activeElement).toBe(anchor);
  });

  // Встроенный список листом сам не становится: лист ему даёт поповер, а
  // оформление пункта листа он берёт от колонки листа (`.ambt-sheet__content`).
  it('holds an embedded select in its column, without a sheet of its own', async () => {
    await mountSheet(() =>
      h(Select, {
        embedded: true,
        'aria-label': 'Доска',
        presentation: 'sheet',
        options: [
          { value: 'dev', label: 'Разработка' },
          { value: 'ops', label: 'Операции' },
        ],
      }),
    );

    expect(document.querySelector(`.${selectClassNames.sheet}`)).toBeNull();
    const list = document.querySelector('[role="listbox"]') as HTMLElement;
    expect(list.closest(`.${sheetClassNames.content}`)?.closest('[role="dialog"]')).toBe(
      dialogOf(),
    );
  });

  it('turns into a sheet on a narrow window by itself', async () => {
    installSheetMedia(true);
    mount(Popover, {
      props: { open: true, anchor: makeAnchor(), width: 280, label: 'Выбор доски' },
      slots: { default: () => h('button', { type: 'button' }, 'Бэклог') },
      attachTo: document.body,
    });
    await flushPromises();

    expect(backdropOf()).not.toBeNull();
    expect(panelOf()).toBeNull();
    expect(dialogOf()?.classList.contains(popoverClassNames.sheet)).toBe(true);
  });

  // Смена вида у открытого поповера содержимое не пересоздаёт: обёртка слота
  // стоит на том же месте дерева в обоих видах. Узел с фокусом остаётся в
  // документе, и фокус — на нём, а не на `initialFocus` и не в `body`.
  it('keeps the content and the focus when the open popover changes its view', async () => {
    const media = installSheetMedia(false);
    mount(WithSearch, {
      props: { anchor: makeAnchor(), presentation: 'auto' },
      attachTo: document.body,
    });
    await flushPromises();
    expect(panelOf()).not.toBeNull();
    const search = searchOf() as HTMLInputElement;
    expect(document.activeElement).toBe(search);
    // В панели обёртка содержимого — узел без коробки (`display: contents`).
    expect(search.parentElement?.className).toBe(popoverClassNames.body);

    await media.set(true);
    expect(backdropOf()).not.toBeNull();
    expect(searchOf()).toBe(search);
    expect(search.parentElement?.className).toBe(sheetClassNames.content);
    expect(document.activeElement).toBe(search);

    await media.set(false);
    expect(backdropOf()).toBeNull();
    expect(panelOf()?.style.top).toBe('146px');
    expect(searchOf()).toBe(search);
    expect(document.activeElement).toBe(search);
  });

  // Ради этого содержимое и не пересоздаётся: поворот телефона у открытого
  // поповера не стирает то, что успели набрать в поиске встроенного списка.
  it('keeps the typed query of an embedded select when the open popover changes its view', async () => {
    const media = installSheetMedia(false);
    const user = userEvent.setup();
    mount(Popover, {
      props: { open: true, anchor: makeAnchor(), width: 280, label: 'Выбор доски' },
      slots: {
        default: () =>
          h(Select, {
            embedded: true,
            'aria-label': 'Доска',
            options: [
              { value: 'dev', label: 'Разработка' },
              { value: 'ops', label: 'Операции' },
            ],
          }),
      },
      attachTo: document.body,
    });
    await flushPromises();
    const search = document.querySelector<HTMLInputElement>(
      '[role="combobox"]',
    ) as HTMLInputElement;
    search.focus();
    await user.keyboard('Опе');
    expect(search.value).toBe('Опе');
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(1);

    await media.set(true);
    expect(backdropOf()).not.toBeNull();
    expect(document.querySelector('[role="combobox"]')).toBe(search);
    expect(search.value).toBe('Опе');
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(1);
    expect(document.activeElement).toBe(search);

    await media.set(false);
    expect(backdropOf()).toBeNull();
    expect(document.querySelector('[role="combobox"]')).toBe(search);
    expect(search.value).toBe('Опе');
    expect(document.activeElement).toBe(search);
  });

  // iOS ужимает клавиатурой только visual viewport: лист, прижатый к низу
  // слоя, ушёл бы под неё вместе со строкой поиска внутри.
  it('lifts the sheet over the on-screen keyboard while open', async () => {
    const viewport = Object.assign(new EventTarget(), { height: 468, offsetTop: 0 });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    const removeListener = vi.spyOn(viewport, 'removeEventListener');
    try {
      const wrapper = await mountSheet(() => h('button', { type: 'button' }, 'Бэклог'));
      // jsdom: окно 768 в высоту; 768 − 468.
      expect(layerOf()?.style.paddingBottom).toBe('300px');

      await wrapper.setProps({ open: false });
      await flushPromises();
      expect(layerOf()).toBeNull();
      expect(removeListener).toHaveBeenCalledWith('resize', expect.any(Function));
      expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function));
    } finally {
      Reflect.deleteProperty(window, 'visualViewport');
    }
  });
});

/**
 * Открытый лист не сжимается (ADR-058, «Риски», п. 2; K-09). Плашки карточки
 * задачи — поповер со встроенным поисковым списком: лист прижат к низу и
 * высотой по содержимому, и пока сужается выдача, его верх со строкой поиска
 * ехал бы вниз. Раскладку jsdom не считает — высоту поверхности сообщает
 * подменённый наблюдатель, удержание видно по инлайн-`min-height`.
 */
describe('Popover sheet keeps its height (vue)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  const dialogOf = (): HTMLElement =>
    document.querySelector<HTMLElement>('[role="dialog"]') as HTMLElement;

  const boards = [
    { value: 'dev', label: 'Разработка' },
    { value: 'ops', label: 'Операции' },
    { value: 'qa', label: 'Тестирование' },
  ];

  const mountBoardPicker = async (presentation: 'auto' | 'panel' | 'sheet' = 'sheet') => {
    const wrapper = mount(Popover, {
      props: { open: true, anchor: makeAnchor(), width: 280, label: 'Выбор доски', presentation },
      slots: {
        default: () => h(Select, { embedded: true, 'aria-label': 'Доска', options: boards }),
      },
      attachTo: document.body,
    });
    await flushPromises();
    return wrapper;
  };

  // «Доска»: 347 → 179 px. Поверхность листа поповера — сама панель; пустая
  // выдача остаётся в листе прежней высоты.
  it('keeps the height it reached while the query narrows the list inside', async () => {
    const user = userEvent.setup();
    const sheet = installSheetResize();
    await mountBoardPicker();
    const dialog = dialogOf();

    sheet.resize(dialog, 347);
    expect(dialog.style.minHeight).toBe('min(347px, 50%)');

    (document.querySelector('[role="combobox"]') as HTMLInputElement).focus();
    await user.keyboard('Опер');
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(1);
    sheet.resize(dialog, 179);
    expect(dialog.style.minHeight).toBe('min(347px, 50%)');

    await user.keyboard('x');
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(0);
    sheet.resize(dialog, 120);
    expect(dialog.style.minHeight).toBe('min(347px, 50%)');
  });

  /**
   * Как плашки карточки задачи в трекере: строкой поиска управляет родитель
   * поповера и фильтрует выдачу сам. Запрос читается в рендере родителя, а не в
   * слоте, — и каждый символ перерисовывает `Popover` с новым слотом и новым
   * слушателем `close`: удержание не должно сниматься и на этом. `countRender`
   * считает перерисовки родителя.
   */
  const ControlledBoardPicker = defineComponent({
    props: {
      anchor: { type: Object as PropType<HTMLElement>, required: true },
      countRender: { type: Function as PropType<() => void>, required: true },
    },
    setup(props) {
      const query = ref('');
      return () => {
        const current = query.value;
        props.countRender();
        return h(
          Popover,
          {
            open: true,
            anchor: props.anchor,
            width: 280,
            label: 'Выбор доски',
            presentation: 'sheet',
            onClose: () => {
              query.value = '';
            },
          },
          {
            default: () =>
              h(Select, {
                embedded: true,
                'aria-label': 'Доска',
                options: boards.filter((board) => board.label.startsWith(current)),
                searchValue: current,
                'onUpdate:searchValue': (next: string) => {
                  query.value = next;
                },
                filterOptions: false,
              }),
          },
        );
      };
    },
  });

  // Поиском управляет родитель поповера: новый слот и слушатель `close` на
  // каждом символе удержание не снимают.
  it('keeps the height while the parent re-renders it on every typed character', async () => {
    const user = userEvent.setup();
    const sheet = installSheetResize();
    const countRender = vi.fn();
    mount(ControlledBoardPicker, {
      props: { anchor: makeAnchor(), countRender },
      attachTo: document.body,
    });
    await flushPromises();
    const dialog = dialogOf();

    sheet.resize(dialog, 347);
    expect(dialog.style.minHeight).toBe('min(347px, 50%)');
    const rendersBefore = countRender.mock.calls.length;

    (document.querySelector('[role="combobox"]') as HTMLInputElement).focus();
    await user.keyboard('Опер');
    await flushPromises();
    expect(countRender.mock.calls.length).toBeGreaterThanOrEqual(rendersBefore + 4);
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(1);
    sheet.resize(dialog, 179);
    expect(dialog.style.minHeight).toBe('min(347px, 50%)');
    expect(sheet.observes(dialog)).toBe(true);
  });

  // Закрытие снимает удержание, и следующее открытие снова по содержимому.
  it('drops the hold on close and starts afresh on the next open', async () => {
    const sheet = installSheetResize();
    const wrapper = await mountBoardPicker();
    const dialog = dialogOf();
    sheet.resize(dialog, 347);

    await wrapper.setProps({ open: false });
    await flushPromises();

    expect(layerOf()).toBeNull();
    expect(dialog.style.minHeight).toBe('');
    expect(sheet.observes(dialog)).toBe(false);

    await wrapper.setProps({ open: true });
    await flushPromises();
    const next = dialogOf();
    expect(next.style.minHeight).toBe('');
    sheet.resize(next, 179);
    expect(next.style.minHeight).toBe('min(179px, 50%)');
  });

  // Панель от 768 стоит у якоря, и её высоту держит план, а не удержание листа.
  it('leaves the panel alone', async () => {
    const sheet = installSheetResize();
    await mountBoardPicker('panel');

    expect(sheet.observes(dialogOf())).toBe(false);
    expect(dialogOf().style.minHeight).toBe('');
  });

  // Панель и лист поповера — один узел: удержание листа, оставшись на нём,
  // растянуло бы панель у якоря. Возврат к листу начинает удержание заново.
  it('drops the hold from the panel as the window crosses 768 while open', async () => {
    const media = installSheetMedia(true);
    const sheet = installSheetResize();
    await mountBoardPicker('auto');
    const dialog = dialogOf();
    sheet.resize(dialog, 347);

    await media.set(false);

    expect(dialogOf()).toBe(dialog);
    expect(dialog.classList.contains(popoverClassNames.panel)).toBe(true);
    expect(dialog.style.minHeight).toBe('');
    expect(sheet.observes(dialog)).toBe(false);

    await media.set(true);

    expect(dialog.classList.contains(popoverClassNames.sheet)).toBe(true);
    expect(dialog.style.minHeight).toBe('');
    expect(sheet.observes(dialog)).toBe(true);
  });
});

/**
 * Протяжка указателем. jsdom не знает `PointerEvent` — мышиное событие с
 * `pointerId`, как в тестах ядра. Палец постоял перед отпусканием: броска нет.
 */
const swipe = async (target: Element, from: number, to: number): Promise<void> => {
  let time = 1000;
  const now = vi.spyOn(performance, 'now').mockImplementation(() => time);
  const pointer = (type: string, clientY: number): void => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientY, button: 0 });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    target.dispatchEvent(event);
  };
  pointer('pointerdown', from);
  time += 10;
  pointer('pointermove', (from + to) / 2);
  time += 10;
  pointer('pointermove', to);
  time += 200;
  pointer('pointerup', to);
  now.mockRestore();
  await flushPromises();
};

describe('Popover sheet detents and swipe (vue)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  const mountSheet = async (props: Record<string, unknown> = {}) => {
    const wrapper = mount(Popover, {
      props: {
        open: true,
        anchor: makeAnchor(),
        width: 280,
        label: 'Выбор доски',
        presentation: 'sheet' as const,
        ...props,
      },
      slots: { default: () => h('button', { type: 'button' }, 'Бэклог') },
      attachTo: document.body,
    });
    await flushPromises();
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]') as HTMLElement;
    const handle = dialog.querySelector<HTMLButtonElement>(
      `.${sheetClassNames.grabber}`,
    ) as HTMLButtonElement;
    return { wrapper, dialog, handle };
  };

  // L3-24g: нажатие на ручку раскрывает лист и сворачивает обратно.
  it('toggles the detent on a press on the handle', async () => {
    const user = userEvent.setup();
    const { dialog, handle } = await mountSheet({
      expandLabel: 'Развернуть',
      collapseLabel: 'Свернуть',
    });
    expect(dialog.classList.contains(sheetClassNames.surfaceCollapsed)).toBe(true);
    expect(handle).toHaveAccessibleName('Развернуть');

    await user.click(handle);

    expect(dialog.classList.contains(sheetClassNames.surfaceExpanded)).toBe(true);
    expect(handle.getAttribute('aria-expanded')).toBe('true');
    expect(handle).toHaveAccessibleName('Свернуть');

    await user.click(handle);

    expect(dialog.classList.contains(sheetClassNames.surfaceCollapsed)).toBe(true);
    expect(handle.getAttribute('aria-expanded')).toBe('false');
  });

  // L3-15: смахнутый вниз лист просит закрыться, как щелчок мимо.
  it('asks to close as outside once swiped down', async () => {
    const { wrapper, handle } = await mountSheet();

    await swipe(handle, 100, 260);

    expect(wrapper.emitted('close')).toEqual([['outside']]);
  });

  // Каждое открытие — со свёрнутого листа.
  it('opens collapsed again after a close', async () => {
    const user = userEvent.setup();
    const { wrapper, handle } = await mountSheet();
    await user.click(handle);

    await wrapper.setProps({ open: false });
    await flushPromises();
    await wrapper.setProps({ open: true });
    await flushPromises();

    const dialog = document.querySelector<HTMLElement>('[role="dialog"]') as HTMLElement;
    expect(dialog.classList.contains(sheetClassNames.surfaceCollapsed)).toBe(true);
    expect(dialog.querySelector(`.${sheetClassNames.grabber}`)?.getAttribute('aria-expanded')).toBe(
      'false',
    );
  });
});
