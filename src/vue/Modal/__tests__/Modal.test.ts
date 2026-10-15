import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { modalClassNames, SHEET_EXIT_MS } from '../../../core/Modal';
import Modal from '../Modal.vue';

const mountModal = (open = true) =>
  mount(Modal, {
    props: { open, title: 'Окно', closeLabel: 'Закрыть' },
    slots: { default: '<p>Содержимое</p>' },
    attachTo: document.body,
  });

describe('Modal (vue)', () => {
  it('opens the native dialog when asked', () => {
    const wrapper = mountModal(true);

    expect(wrapper.element.tagName).toBe('DIALOG');
    expect((wrapper.element as HTMLDialogElement).open).toBe(true);
    expect(wrapper.text()).toContain('Содержимое');
  });

  it('keeps the dialog closed while open is false', () => {
    const wrapper = mountModal(false);

    expect((wrapper.element as HTMLDialogElement).open).toBe(false);
  });

  // Вторая строка шапки: чей это диалог. Без пропа её быть не должно вовсе —
  // у диалогов о действии подписывать нечего.
  it('shows the subtitle only when it is given', () => {
    expect(mountModal(true).find(`.${modalClassNames.subtitle}`).exists()).toBe(false);

    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', subtitle: 'a@test.test', closeLabel: 'Закрыть' },
      attachTo: document.body,
    });

    expect(wrapper.get(`.${modalClassNames.subtitle}`).text()).toBe('a@test.test');
    // Подзаголовок описывает диалог: без связки скринридер объявил бы одно имя.
    const describedBy = wrapper.attributes('aria-describedby');
    expect(describedBy).toBe(wrapper.get(`.${modalClassNames.subtitle}`).attributes('id'));
  });

  it('keeps the dialog undescribed when there is no subtitle', () => {
    expect(mountModal(true).attributes('aria-describedby')).toBeUndefined();
  });

  it('appends the subtitle to a consumer-supplied description', () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', subtitle: 'mail@ambt.app', closeLabel: 'Закрыть' },
      attrs: { 'aria-describedby': 'consumer-desc' },
      attachTo: document.body,
    });

    const ids = wrapper.attributes('aria-describedby')?.split(' ') ?? [];

    expect(ids[0]).toBe('consumer-desc');
    expect(ids[1]).toBe(wrapper.find('.ambt-modal__subtitle').attributes('id'));
  });

  // Без подзаголовка атрибут вообще не наш: потребитель мог связать своё
  // описание, и затирать его значением `undefined` компонент не вправе.
  it('leaves a consumer-supplied description alone', () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть' },
      attrs: { 'aria-describedby': 'consumer-desc' },
      attachTo: document.body,
    });

    expect(wrapper.attributes('aria-describedby')).toBe('consumer-desc');
  });

  it('asks to close from the header button', async () => {
    const wrapper = mountModal(true);

    await wrapper.get(`.${modalClassNames.close}`).trigger('click');

    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  // Esc закрывает диалог силами платформы, и состояние снаружи обязано об этом
  // узнать: без синхронизации повторное открытие не сработает. Нажатие тут не
  // сыграть — jsdom закрытие по Esc не реализует, — поэтому шлём ровно то
  // событие, которым платформа об этом и сообщает.
  // Ручка — единственный орган листа: жестом её тянут, нажатием переключают
  // положение, и этот путь обязан быть доступен с клавиатуры.
  it('switches the sheet detent from the handle', async () => {
    const wrapper = mountModal(true);
    const handle = wrapper.get(`.${modalClassNames.grabber}`);

    expect(handle.element.tagName).toBe('BUTTON');
    expect(handle.attributes('aria-expanded')).toBe('false');
    expect(handle.attributes('aria-label')).toBe('Развернуть');

    // Указателем ручка только тянется: нажатие пальцем положение не меняет.
    // `trigger` не даёт задать `detail` — событие собираем сами.
    handle.element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    await nextTick();

    expect(handle.attributes('aria-expanded')).toBe('false');

    await handle.trigger('click');

    expect(handle.attributes('aria-expanded')).toBe('true');
    expect(handle.attributes('aria-label')).toBe('Свернуть');
    expect(wrapper.classes()).toContain(modalClassNames.expanded);

    await handle.trigger('click');

    expect(wrapper.classes()).not.toContain(modalClassNames.expanded);
  });

  it('asks to close when the platform cancels', async () => {
    const wrapper = mountModal(true);

    wrapper.element.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  // Подложка у `<dialog>` — его собственный `::backdrop`, и клик по ней приходит
  // на сам диалог. Клик по содержимому закрывать не должен.
  it('closes on a backdrop click and ignores clicks inside', async () => {
    const wrapper = mountModal(true);

    // Нажатие и клик оба на затемнении — так выглядит настоящий щелчок мимо.
    wrapper.element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('close')).toHaveLength(1);

    wrapper.get('p').element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    wrapper.get('p').element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  // Выделение текста в форме с отпусканием кнопки над затемнением: браузер шлёт
  // `click` ближайшему общему предку, то есть самому диалогу. Закрывать по нему
  // значило бы терять набранное.
  it('ignores a click that started inside the panel', async () => {
    const wrapper = mountModal(true);
    const inside = wrapper.get('p').element;

    inside.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('close')).toBeUndefined();
  });

  it('keeps the surface on an inner panel, not on the dialog node', () => {
    const wrapper = mountModal(true);

    // Поверхность на диалоге сделала бы его содержащим блоком для портала
    // списка `Select` — контракт `resolveSelectDropdownTarget` это запрещает.
    expect(wrapper.find(`.${modalClassNames.panel}`).exists()).toBe(true);
    expect(wrapper.get(`.${modalClassNames.panel}`).element.parentElement).toBe(wrapper.element);
  });

  it('renders the actions footer only with a slot', () => {
    const without = mountModal(true);
    expect(without.find(`.${modalClassNames.actions}`).exists()).toBe(false);

    const withActions = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть' },
      slots: { actions: '<button type="button">Ок</button>' },
      attachTo: document.body,
    });
    expect(withActions.find(`.${modalClassNames.actions}`).exists()).toBe(true);
  });

  // Окна-формы вики: в листе кнопки делят ширину (WK-21.3, AMBT-143).
  it('marks the footer to fill the sheet on sheetActions fill', () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Новая страница', closeLabel: 'Закрыть', sheetActions: 'fill' },
      slots: { actions: '<button type="button">Отмена</button>' },
      attachTo: document.body,
    });
    expect(wrapper.get(`.${modalClassNames.actions}`).classes()).toContain(
      modalClassNames.actionsFill,
    );
    wrapper.unmount();
  });

  // Подвал гарда (прототип :1188–1192): ссылка-действие слева, распорка, кнопки
  // справа. Крестик у модалки остаётся (ADR-028, решение 4).
  it('lays the start group out before a spacer and the actions', () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Сохранить изменения?', closeLabel: 'Вернуться к задаче' },
      slots: {
        'actions-start': '<button type="button">Закрыть без сохранения</button>',
        actions: '<button type="button">Вернуться</button><button type="button">Сохранить</button>',
      },
      attachTo: document.body,
    });
    const [start, spacer, ...buttons] = Array.from(
      wrapper.get(`.${modalClassNames.actions}`).element.children,
    );

    expect(start?.classList.contains(modalClassNames.actionsStart)).toBe(true);
    expect(start?.textContent).toBe('Закрыть без сохранения');
    expect(spacer?.classList.contains(modalClassNames.actionsSpacer)).toBe(true);
    expect(buttons.map((node) => node.textContent)).toStrictEqual(['Вернуться', 'Сохранить']);
    expect(wrapper.get(`.${modalClassNames.close}`).attributes('aria-label')).toBe(
      'Вернуться к задаче',
    );
  });

  // Ссылка-действие без правых кнопок не должна пропадать вместе с подвалом.
  it('renders the footer for the start group alone', () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть' },
      slots: { 'actions-start': '<button type="button">Удалить фото</button>' },
      attachTo: document.body,
    });

    expect(
      wrapper.get(`.${modalClassNames.actions} > .${modalClassNames.actionsStart}`).text(),
    ).toBe('Удалить фото');
  });

  // Без левой группы подвал — прежний ряд кнопок: ни группы, ни распорки.
  it('keeps the plain footer without a start group', () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть' },
      slots: { actions: '<button type="button">Ок</button>' },
      attachTo: document.body,
    });
    const footer = wrapper.get(`.${modalClassNames.actions}`).element;

    expect(Array.from(footer.children).map((node) => node.tagName)).toStrictEqual(['BUTTON']);
  });

  // Объект слотов нереактивен: вид, закешированный по слотам первого рендера, не
  // заметил бы группу, появившуюся позже, — подвал по условию так и не возник бы.
  it('picks up a footer slot that appears after mount', async () => {
    const withStart = ref(false);
    const Host = defineComponent({
      setup: () => () =>
        h(
          Modal,
          { open: true, title: 'Окно', closeLabel: 'Закрыть' },
          withStart.value
            ? { 'actions-start': () => h('button', { type: 'button' }, 'Закрыть без сохранения') }
            : {},
        ),
    });
    const wrapper = mount(Host, { attachTo: document.body });
    expect(wrapper.find(`.${modalClassNames.actions}`).exists()).toBe(false);

    withStart.value = true;
    await nextTick();

    expect(wrapper.get(`.${modalClassNames.actionsStart}`).text()).toBe('Закрыть без сохранения');
    wrapper.unmount();
  });

  // Диалог, размонтированный открытым, оставил бы страницу инертной: верхний
  // слой снимает не размонтирование узла, а close().
  it('closes the dialog on unmount', () => {
    const wrapper = mountModal(true);
    const element = wrapper.element as HTMLDialogElement;

    wrapper.unmount();

    expect(element.open).toBe(false);
    // Слушатель `close` на узле ещё жив: закрытие размонтированием — своё, не просьба.
    expect(wrapper.emitted('close')).toBeUndefined();
  });
});

/**
 * jsdom стилей не применяет, и ручка для него видима — компонент считает себя
 * листом. Диалог по центру изображаем так же, как его узнаёт скрипт: ручка
 * спрятана.
 */
const asDesktop = (element: Element): void => {
  (element.querySelector(`.${modalClassNames.grabber}`) as HTMLElement).style.display = 'none';
};

describe('Modal (vue) — шапка и описание', () => {
  it('renders the meta slot right of the title only when passed, with its tone', () => {
    expect(mountModal(true).find(`.${modalClassNames.meta}`).exists()).toBe(false);

    const wrapper = mount(Modal, {
      props: { open: true, title: 'Колонки доски', closeLabel: 'Закрыть', metaTone: 'warning' },
      slots: { meta: '20 из 20' },
      attachTo: document.body,
    });
    const meta = wrapper.get(`.${modalClassNames.meta}`);

    expect(meta.text()).toBe('20 из 20');
    expect(meta.classes()).toContain(modalClassNames.metaWarning);
    // [заголовок][мета][Закрыть] — мета между колонкой имени и кнопкой.
    expect(
      Array.from(wrapper.get(`.${modalClassNames.header}`).element.children).map(
        (node) => node.className,
      ),
    ).toStrictEqual([
      modalClassNames.heading,
      `${modalClassNames.meta} ${modalClassNames.metaWarning}`,
      modalClassNames.close,
    ]);
  });

  it('renders the description slot first in the body and describes the dialog by it', () => {
    const wrapper = mount(Modal, {
      props: {
        open: true,
        title: 'Архивировать доску?',
        subtitle: 'a@test.test',
        closeLabel: 'Закрыть',
      },
      attrs: { 'aria-describedby': 'consumer-desc' },
      slots: {
        description: 'Доска и все её задачи переедут в архив.',
        default: '<p>Содержимое</p>',
      },
      attachTo: document.body,
    });
    const body = wrapper.get(`.${modalClassNames.body}`);
    const description = body.element.firstElementChild as HTMLElement;
    const subtitle = wrapper.get(`.${modalClassNames.subtitle}`).element;

    expect(description.classList.contains(modalClassNames.description)).toBe(true);
    expect(description.textContent).toBe('Доска и все её задачи переедут в архив.');
    expect(body.classes()).toContain(modalClassNames.bodyDescribed);
    // Чужое первым, затем порядок чтения: подзаголовок в шапке, описание в теле.
    expect(wrapper.attributes('aria-describedby')).toBe(
      `consumer-desc ${subtitle.id} ${description.id}`,
    );
  });

  it('keeps the body plain without a description slot', () => {
    const wrapper = mountModal(true);

    expect(wrapper.find(`.${modalClassNames.description}`).exists()).toBe(false);
    expect(wrapper.get(`.${modalClassNames.body}`).classes()).not.toContain(
      modalClassNames.bodyDescribed,
    );
  });

  // Умолчания у подписи нет: без `closeText` в шапке один знак, а имя кнопки
  // даёт невидимый `closeLabel` — как было до разбора модалок.
  it('keeps the close button a bare glyph named by closeLabel', () => {
    const close = mountModal(true).get(`.${modalClassNames.close}`);

    expect(close.text()).toBe('✕');
    expect(close.classes()).not.toContain(modalClassNames.closeText);
    expect(close.attributes('aria-label')).toBe('Закрыть');
  });

  // «Закрыть ×» кадра A2 (:1677): подпись видима, знак после неё скрыт от
  // скринридера — в имени кнопки его нет.
  it('shows the close caption with a hidden glyph', () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть', closeText: 'Закрыть' },
      attachTo: document.body,
    });
    const close = wrapper.get(`.${modalClassNames.close}`);

    expect(close.classes()).toContain(modalClassNames.closeText);
    expect(close.text()).toBe('Закрыть ×');
    expect(close.get('[aria-hidden="true"]').text()).toBe('×');
  });

  // Имя кнопки — `closeLabel`, подпись его не вытесняет и с ним не склеивается.
  it('names the close button by closeLabel next to its caption', () => {
    const wrapper = mount(Modal, {
      props: {
        open: true,
        title: 'Сохранить изменения?',
        closeLabel: 'Вернуться к задаче',
        closeText: 'Вернуться',
      },
      attachTo: document.body,
    });
    const close = wrapper.get(`.${modalClassNames.close}`);

    expect(close.attributes('aria-label')).toBe('Вернуться к задаче');
    expect(close.text()).toBe('Вернуться ×');
  });

  // Имя ставится всегда, в обоих видах кнопки: выводить его из подписи значило бы
  // оставить без имени тех, кто подписи не просил, — а знак от скринридера скрыт.
  it('keeps an accessible name in both shapes of the button', async () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть окно' },
      attachTo: document.body,
    });

    expect(wrapper.get(`.${modalClassNames.close}`).attributes('aria-label')).toBe('Закрыть окно');

    await wrapper.setProps({ closeText: 'Закрыть' });

    expect(wrapper.get(`.${modalClassNames.close}`).attributes('aria-label')).toBe('Закрыть окно');
  });

  // Слот перекрывает проп — как у прочих текстовых слотов кита.
  it('lets the close-text slot override the prop', () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть', closeText: 'Проп' },
      slots: { 'close-text': 'Слот' },
      attachTo: document.body,
    });

    expect(wrapper.get(`.${modalClassNames.close}`).text()).toBe('Слот ×');
  });
});

describe('Modal (vue) — фокус', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // Платформа отдала бы фокус крестику, и первый Enter закрывал бы форму.
  it('puts focus on the panel when it opens, not on the close button', () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть' },
      slots: { default: '<input aria-label="Название" />' },
      attachTo: document.body,
    });

    expect(document.activeElement).toBe(wrapper.get(`.${modalClassNames.panel}`).element);
  });

  it('puts focus on the first field for first-field', () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть', initialFocus: 'first-field' },
      slots: { default: '<button type="button">Шаблон</button><input aria-label="Название" />' },
      attachTo: document.body,
    });

    expect(document.activeElement).toBe(wrapper.get('input').element);
  });

  // Окна смонтированы закрытыми: фокус ставится на открытии, а не при монтировании.
  it('focuses an element target when the closed modal opens', async () => {
    const target = document.createElement('button');
    document.body.append(target);
    const wrapper = mount(Modal, {
      props: { open: false, title: 'Окно', closeLabel: 'Закрыть', initialFocus: target },
      attachTo: document.body,
    });
    expect(document.activeElement).not.toBe(target);

    await wrapper.setProps({ open: true });

    expect(document.activeElement).toBe(target);
  });

  // Поле под `v-if="open"` получает ссылку в той же пачке post-колбэков, что и
  // открытие, а родитель к этому моменту передал в `initialFocus` ещё `null`. В
  // React ссылка читается в эффекте и уже привязана — адаптеры должны совпадать.
  describe('field mounted together with the open modal', () => {
    const Form = defineComponent({
      props: { open: { type: Boolean, required: true } },
      setup(props) {
        const nameRef = ref<HTMLInputElement | null>(null);
        return () =>
          h(
            Modal,
            { open: props.open, title: 'Окно', closeLabel: 'Закрыть', initialFocus: nameRef.value },
            {
              default: () =>
                props.open
                  ? [
                      h('button', { type: 'button' }, 'Шаблон'),
                      h('input', { ref: nameRef, 'aria-label': 'Название' }),
                    ]
                  : [],
            },
          );
      },
    });

    it('focuses it when the closed modal opens', async () => {
      const wrapper = mount(Form, { props: { open: false }, attachTo: document.body });

      await wrapper.setProps({ open: true });
      await nextTick();

      expect(document.activeElement).toBe(wrapper.get('input').element);
    });

    it('focuses it when the modal mounts open', async () => {
      const wrapper = mount(Form, { props: { open: true }, attachTo: document.body });

      await nextTick();

      expect(document.activeElement).toBe(wrapper.get('input').element);
    });

    // То же опоздание, но цель задана строкой: тела в первый проход ещё нет, и
    // без второй попытки форма открывалась бы без набора — в React поле в этом
    // случае фокусируется.
    const StringForm = defineComponent({
      props: { open: { type: Boolean, required: true } },
      setup(props) {
        return () =>
          h(
            Modal,
            {
              open: props.open,
              title: 'Окно',
              closeLabel: 'Закрыть',
              initialFocus: 'first-field' as const,
            },
            {
              default: () =>
                props.open
                  ? [
                      h('button', { type: 'button' }, 'Шаблон'),
                      h('input', { 'aria-label': 'Название' }),
                    ]
                  : [],
            },
          );
      },
    });

    it('focuses the first field for first-field when the closed modal opens', async () => {
      const wrapper = mount(StringForm, { props: { open: false }, attachTo: document.body });

      await wrapper.setProps({ open: true });
      await nextTick();

      expect(document.activeElement).toBe(wrapper.get('input').element);
    });

    it('focuses the first field for first-field when the modal mounts open', async () => {
      const wrapper = mount(StringForm, { props: { open: true }, attachTo: document.body });

      await nextTick();

      expect(document.activeElement).toBe(wrapper.get('input').element);
    });
  });

  it('returns focus to the requested element after closing', async () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть', returnFocus: trigger },
      attachTo: document.body,
    });
    asDesktop(wrapper.element);

    await wrapper.setProps({ open: false });
    await Promise.resolve();

    expect(document.activeElement).toBe(trigger);
  });
});

describe('Modal (vue) — занятое окно', () => {
  it('refuses Esc, the backdrop and the close button while busy', async () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть', busy: true },
      slots: { default: '<p>Содержимое</p>' },
      attachTo: document.body,
    });
    const cancel = new Event('cancel', { bubbles: true, cancelable: true });

    wrapper.element.dispatchEvent(cancel);
    wrapper.element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();

    expect(cancel.defaultPrevented).toBe(true);
    expect(wrapper.emitted('close')).toBeUndefined();
    expect(wrapper.get(`.${modalClassNames.close}`).attributes('disabled')).toBeDefined();
    expect(wrapper.classes()).toContain(modalClassNames.busy);
  });

  // Chromium (CloseWatcher) без активации пользователя шлёт `cancel` некапельным
  // и закрывает диалог вопреки `preventDefault`. Занятое окно показывается снова,
  // а `open` потребителя и диалог не расходятся.
  it('shows the dialog again when the platform closes it while busy', async () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть', busy: true },
      attachTo: document.body,
    });
    const dialog = wrapper.element as HTMLDialogElement;
    asDesktop(dialog);

    dialog.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: false }));
    (document.activeElement as HTMLElement).blur();
    dialog.close();

    expect(dialog.open).toBe(true);
    expect(wrapper.emitted('close')).toBeUndefined();
    expect(document.activeElement).toBe(wrapper.get(`.${modalClassNames.panel}`).element);

    await wrapper.setProps({ open: false, busy: false });

    expect(dialog.open).toBe(false);
    expect(wrapper.emitted('exited')).toHaveLength(1);
    wrapper.unmount();
  });

  it('accepts close requests again once the request is over', async () => {
    const wrapper = mount(Modal, {
      props: { open: true, title: 'Окно', closeLabel: 'Закрыть', busy: true },
      attachTo: document.body,
    });

    await wrapper.setProps({ busy: false });
    wrapper.element.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));

    expect(wrapper.emitted('close')).toHaveLength(1);
  });
});

describe('Modal (vue) — выход', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('emits exited once the sheet has slid away', async () => {
    vi.useFakeTimers();
    const wrapper = mountModal(true);
    const dialog = wrapper.element as HTMLDialogElement;

    await wrapper.setProps({ open: false });
    // Лист ещё едет вниз: содержимое на экране, событие рано.
    expect(dialog.open).toBe(true);
    expect(wrapper.emitted('exited')).toBeUndefined();

    vi.advanceTimersByTime(SHEET_EXIT_MS);

    expect(dialog.open).toBe(false);
    expect(wrapper.emitted('exited')).toHaveLength(1);
  });

  it('emits exited right away when there is no exit to play', async () => {
    const wrapper = mountModal(true);
    asDesktop(wrapper.element);

    await wrapper.setProps({ open: false });

    expect((wrapper.element as HTMLDialogElement).open).toBe(false);
    expect(wrapper.emitted('exited')).toHaveLength(1);
    // `close` от собственного закрытия — не просьба закрыть.
    expect(wrapper.emitted('close')).toBeUndefined();
  });

  // Выхода не было — вернули раньше, чем лист доехал: и сообщать не о чем.
  it('skips exited when open comes back before the sheet is gone', async () => {
    vi.useFakeTimers();
    const wrapper = mountModal(true);

    await wrapper.setProps({ open: false });
    await wrapper.setProps({ open: true });
    vi.advanceTimersByTime(SHEET_EXIT_MS);

    expect((wrapper.element as HTMLDialogElement).open).toBe(true);
    expect(wrapper.emitted('exited')).toBeUndefined();
  });

  // Диалог закрыт помимо кита (платформа закрывает его сама, если Esc гасили без
  // активации между нажатиями): кит просит закрыть, а `exited` приходит, когда
  // `open` упал, — сразу, листу уезжать уже нечему. Иначе потребитель не сбросил
  // бы состояние окна.
  it('asks to close after the platform closed the dialog and emits exited once open drops', async () => {
    vi.useFakeTimers();
    const wrapper = mountModal(true);

    (wrapper.element as HTMLDialogElement).close();

    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(wrapper.emitted('exited')).toBeUndefined();

    await wrapper.setProps({ open: false });

    expect(wrapper.classes()).not.toContain(modalClassNames.closing);
    expect(wrapper.emitted('exited')).toHaveLength(1);
  });

  // Окно, закрытое заменой, не уезжает вниз: иначе два листа ехали бы разом.
  it('closes a replaced sheet at once, without the exit', async () => {
    vi.useFakeTimers();
    const wrapper = mountModal(true);

    await wrapper.setProps({ open: false, replaced: true });

    expect((wrapper.element as HTMLDialogElement).open).toBe(false);
    expect(wrapper.classes()).not.toContain(modalClassNames.closing);
    expect(wrapper.emitted('exited')).toHaveLength(1);
  });
});

describe('Modal (vue) — переполнение тела', () => {
  it('marks the dialog while the body scrolls and when the scroll reaches the end', async () => {
    const wrapper = mountModal(true);
    const body = wrapper.get(`.${modalClassNames.body}`).element as HTMLElement;
    const metrics = { top: 0 };
    Object.defineProperty(body, 'scrollHeight', { configurable: true, get: () => 400 });
    Object.defineProperty(body, 'clientHeight', { configurable: true, get: () => 100 });
    Object.defineProperty(body, 'scrollTop', { configurable: true, get: () => metrics.top });

    body.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.classes()).toContain(modalClassNames.overflow);
    expect(wrapper.classes()).not.toContain(modalClassNames.overflowEnd);

    metrics.top = 300;
    body.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.classes()).toContain(modalClassNames.overflowEnd);
  });
});
