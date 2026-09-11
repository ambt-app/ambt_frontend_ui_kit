import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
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
