import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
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

  // Диалог, размонтированный открытым, оставил бы страницу инертной: верхний
  // слой снимает не размонтирование узла, а close().
  it('closes the dialog on unmount', () => {
    const wrapper = mountModal(true);
    const element = wrapper.element as HTMLDialogElement;

    wrapper.unmount();

    expect(element.open).toBe(false);
  });
});
