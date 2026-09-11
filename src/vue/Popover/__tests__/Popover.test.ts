import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, type PropType, ref } from 'vue';
import { popoverClassNames } from '../../../core';
import Drawer from '../../Drawer/Drawer.vue';
import Popover from '../Popover.vue';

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
    const plaque = wrapper.findAll('button').find((button) => button.text() === 'Доска');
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
    const wrapper = mount(InDrawer, {
      props: { onDrawerClose, onPopoverClose },
      attachTo: document.body,
    });
    const plaque = wrapper.findAll('button').find((button) => button.text() === 'Доска');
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
