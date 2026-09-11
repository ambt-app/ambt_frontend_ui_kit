import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { modalClassNames } from '../../../core/Modal';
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
  });
});
