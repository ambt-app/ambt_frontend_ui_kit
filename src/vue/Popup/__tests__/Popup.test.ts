import userEvent from '@testing-library/user-event';
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { popupClassNames } from '../../../core/Popup';
import { selectionClassNames } from '../../../core/shared/selection';
import { Popup, PopupItem } from '../index';

describe('Popup (vue)', () => {
  it('renders a menu with its items', () => {
    const wrapper = mount({
      components: { Popup, PopupItem },
      template: `
        <Popup>
          <PopupItem>Rename</PopupItem>
          <PopupItem tone="danger">Archive</PopupItem>
        </Popup>
      `,
    });

    const root = wrapper.get(`.${popupClassNames.root}`);

    expect(root.attributes('role')).toBe('menu');
    expect(wrapper.findAll(`.${popupClassNames.item}`)).toHaveLength(2);
  });

  // Полная строка, а не classes(): та прошла бы и при задвоенном классе, который
  // Vue приклеит сам, если из компонента убрать `inheritAttrs: false`.
  it('merges the consumer class onto the root, keeping it last', () => {
    const wrapper = mount(Popup, { attrs: { class: 'board-menu' } });

    expect(wrapper.attributes('class')).toBe(`${popupClassNames.root} board-menu`);
  });
});

describe('PopupItem (vue)', () => {
  it('defaults to a normal-toned button', () => {
    const wrapper = mount(PopupItem, { slots: { default: 'Rename' } });

    expect(wrapper.classes()).toContain(popupClassNames.item);
    expect(wrapper.classes()).toContain(popupClassNames.itemNormal);
    expect(wrapper.attributes('type')).toBe('button');
    expect(wrapper.attributes('role')).toBe('menuitem');
    expect(wrapper.attributes('disabled')).toBeUndefined();
    expect(wrapper.text()).toBe('Rename');
    // Ни одного слота не передали — в разметке должна остаться только подпись,
    // иначе пустые span-ы съедают gap 8 и пункт разъезжается.
    expect([...wrapper.element.children].map((child) => child.className)).toEqual([
      popupClassNames.itemLabel,
    ]);
  });

  it('renders icon, dot, counter, key and trailing in the layout order', () => {
    const wrapper = mount(PopupItem, {
      props: { dot: true, counter: 12, keyLabel: 'DEV' },
      slots: {
        default: 'Move to',
        icon: '<svg aria-hidden="true" />',
        trailing: '<svg aria-hidden="true" />',
      },
    });

    expect([...wrapper.element.children].map((child) => child.className)).toEqual([
      popupClassNames.itemIcon,
      popupClassNames.itemDot,
      popupClassNames.itemLabel,
      popupClassNames.itemCounter,
      popupClassNames.itemKey,
      popupClassNames.itemTrailing,
    ]);
    expect(wrapper.get(`.${popupClassNames.itemCounter}`).text()).toBe('12');
    expect(wrapper.get(`.${popupClassNames.itemKey}`).text()).toBe('DEV');
  });

  // Ось списка выбора (K-07, K-17) — как в React-адаптере.
  it('puts the selection column first and the dot only into the selected item', () => {
    const picked = mount(PopupItem, {
      props: { selected: true },
      slots: { default: 'Epic', icon: '<svg aria-hidden="true" />' },
    });
    const idle = mount(PopupItem, { props: { selected: false }, slots: { default: 'Story' } });

    expect([...picked.element.children].map((child) => child.className)).toEqual([
      selectionClassNames.slot,
      popupClassNames.itemIcon,
      popupClassNames.itemLabel,
    ]);
    expect(picked.classes()).toContain(popupClassNames.itemSelected);
    expect(picked.get(`.${selectionClassNames.slot}`).attributes('aria-hidden')).toBe('true');
    expect(picked.find(`.${selectionClassNames.dot}`).exists()).toBe(true);
    expect(picked.attributes('role')).toBe('menuitem');
    expect(idle.classes()).not.toContain(popupClassNames.itemSelected);
    expect(idle.get(`.${selectionClassNames.slot}`).element.children).toHaveLength(0);
  });

  // Булев проп без умолчания Vue привёл бы к `false` — и колонка встала бы у
  // каждого пункта. Без оси пункт не меняется.
  it('leaves an item without selected unchanged', () => {
    const wrapper = mount(PopupItem, {
      slots: { default: 'Rename', icon: '<svg aria-hidden="true" />' },
    });

    expect([...wrapper.element.children].map((child) => child.className)).toEqual([
      popupClassNames.itemIcon,
      popupClassNames.itemLabel,
    ]);
    expect(wrapper.attributes('class')).toBe(
      `${popupClassNames.item} ${popupClassNames.itemNormal}`,
    );
  });

  // Подсказка второй строкой: подпись и подсказка — одна колонка на месте подписи,
  // иконка, счётчик, ключ и стрелка остаются в строке пункта.
  it('renders the hint as a second line in one column with the label', () => {
    const wrapper = mount(PopupItem, {
      props: { counter: 0, keyLabel: 'ARC', hint: 'В доске нет колонок — задачу принять некуда' },
      slots: {
        default: 'ARC · Архив',
        icon: '<svg aria-hidden="true" />',
        trailing: '<svg aria-hidden="true" />',
      },
    });

    const text = wrapper.get(`.${popupClassNames.itemText}`).element;

    expect([...wrapper.element.children].map((child) => child.className)).toEqual([
      popupClassNames.itemIcon,
      popupClassNames.itemText,
      popupClassNames.itemCounter,
      popupClassNames.itemKey,
      popupClassNames.itemTrailing,
    ]);
    expect([...text.children].map((child) => child.className)).toEqual([
      popupClassNames.itemLabel,
      popupClassNames.itemHint,
    ]);
    expect(text.children[1]?.textContent?.trim()).toBe(
      'В доске нет колонок — задачу принять некуда',
    );
  });

  // Имя пункта — подпись, подсказка — его описание: скринридер не читает её дважды.
  it('describes the item by its hint through a stable id', async () => {
    const wrapper = mount(PopupItem, {
      props: { hint: 'В доске нет колонок — задачу принять некуда' },
      slots: { default: 'ARC · Архив' },
      attachTo: document.body,
    });

    const id = wrapper.get(`.${popupClassNames.itemHint}`).attributes('id') as string;

    expect(id).toBeTruthy();
    expect(wrapper.attributes('aria-describedby')).toBe(id);
    expect(wrapper.element).toHaveAccessibleName('ARC · Архив');
    expect(wrapper.element).toHaveAccessibleDescription(
      'В доске нет колонок — задачу принять некуда',
    );

    await wrapper.setProps({ hint: 'Доска в архиве' });

    expect(wrapper.attributes('aria-describedby')).toBe(id);
    expect(wrapper.element).toHaveAccessibleDescription('Доска в архиве');
    wrapper.unmount();
  });

  it('takes the hint from the slot over the prop', () => {
    const wrapper = mount(PopupItem, {
      props: { hint: 'Из пропа' },
      slots: { default: 'ARC · Архив', hint: () => 'В доске нет колонок' },
    });

    expect(wrapper.get(`.${popupClassNames.itemHint}`).text()).toBe('В доске нет колонок');
  });

  // Объект слотов нереактивен: вид, закешированный по слотам первого рендера, не
  // заметил бы подсказку, появившуюся позже.
  it('picks up a hint slot that appears after mount', async () => {
    const withHint = ref(false);
    const Host = defineComponent({
      setup: () => () =>
        h(
          PopupItem,
          { disabled: true, focusableWhenDisabled: true },
          withHint.value
            ? { default: () => 'ARC · Архив', hint: () => 'В доске нет колонок' }
            : { default: () => 'ARC · Архив' },
        ),
    });
    const wrapper = mount(Host);
    expect(wrapper.find(`.${popupClassNames.itemHint}`).exists()).toBe(false);

    withHint.value = true;
    await nextTick();

    const hint = wrapper.get(`.${popupClassNames.itemHint}`);
    expect(hint.text()).toBe('В доске нет колонок');
    expect(wrapper.get('button').attributes('aria-describedby')).toBe(hint.attributes('id'));
  });

  it('keeps the description of the consumer next to the hint', async () => {
    const wrapper = mount(PopupItem, {
      props: { hint: 'В доске нет колонок' },
      attrs: { 'aria-describedby': 'board-note' },
      slots: { default: 'ARC · Архив' },
    });

    const id = wrapper.get(`.${popupClassNames.itemHint}`).attributes('id');
    expect(wrapper.attributes('aria-describedby')).toBe(`board-note ${id}`);

    await wrapper.setProps({ hint: undefined });

    expect(wrapper.attributes('aria-describedby')).toBe('board-note');
  });

  // Без подсказки разметка прежняя: ни колонки, ни пустого узла, ни описания —
  // в том числе у пустой строки.
  it('keeps the markup without a hint', async () => {
    const wrapper = mount(PopupItem, { slots: { default: 'ARC · Архив' } });

    const expectPlainMarkup = () => {
      expect([...wrapper.element.children].map((child) => child.className)).toEqual([
        popupClassNames.itemLabel,
      ]);
      expect(wrapper.attributes('aria-describedby')).toBeUndefined();
    };

    expectPlainMarkup();
    await wrapper.setProps({ hint: '' });
    expectPlainMarkup();
  });

  // Погашенный пункт меню в фокусе, и причина читается у него. Прозрачность .55
  // гасит детей пункта, кроме колонки с подсказкой, — подсказка не внутри подписи.
  it('describes a focusable disabled item by its hint outside the dimmed label', async () => {
    const user = userEvent.setup();
    const wrapper = mount(PopupItem, {
      props: {
        disabled: true,
        focusableWhenDisabled: true,
        hint: 'В доске нет колонок — задачу принять некуда',
      },
      slots: { default: 'ARC · Архив' },
      attachTo: document.body,
    });
    const item = wrapper.element as HTMLButtonElement;
    const hint = wrapper.get(`.${popupClassNames.itemHint}`).element;

    expect(wrapper.classes()).toContain(popupClassNames.itemDisabled);
    expect(wrapper.attributes('aria-disabled')).toBe('true');
    expect(hint.closest(`.${popupClassNames.itemLabel}`)).toBeNull();
    expect(hint.parentElement?.className).toBe(popupClassNames.itemText);
    expect(hint.parentElement?.parentElement).toBe(item);

    await user.click(item);

    expect(document.activeElement).toBe(item);
    expect(item).toHaveAccessibleDescription('В доске нет колонок — задачу принять некуда');
    wrapper.unmount();
  });

  it('keeps a zero counter visible', () => {
    const wrapper = mount(PopupItem, { props: { counter: 0 }, slots: { default: 'Backlog' } });

    expect(wrapper.get(`.${popupClassNames.itemCounter}`).text()).toBe('0');
  });

  it('applies the danger and muted tones', async () => {
    const wrapper = mount(PopupItem, { props: { tone: 'danger' }, slots: { default: 'Archive' } });

    expect(wrapper.classes()).toContain(popupClassNames.itemDanger);

    await wrapper.setProps({ tone: 'muted' });

    expect(wrapper.classes()).toContain(popupClassNames.itemMuted);
  });

  /** Пункт остаётся кнопкой формы, если потребитель этого просит: `type` не зашит. */
  it('lets the consumer override the button type', () => {
    const wrapper = mount(PopupItem, { props: { type: 'submit' }, slots: { default: 'Save' } });

    expect(wrapper.attributes('type')).toBe('submit');
  });

  it('disables the button and swallows the click', async () => {
    const onClick = vi.fn();
    const wrapper = mount(PopupItem, {
      props: { tone: 'danger', disabled: true },
      attrs: { onClick },
      slots: { default: 'Archive' },
    });

    await wrapper.trigger('click');

    expect(wrapper.attributes('disabled')).toBeDefined();
    expect(wrapper.attributes('aria-disabled')).toBeUndefined();
    expect(wrapper.classes()).toContain(popupClassNames.itemDisabled);
    expect(wrapper.classes()).not.toContain(popupClassNames.itemDanger);
    expect(onClick).not.toHaveBeenCalled();
  });

  // Пункт меню с клавиатурой (решение владельца 14.09, WAI-ARIA APG): фокус
  // принимает, скринридер читает «недоступно», но ни щелчок, ни Enter, ни пробел
  // его не выбирают.
  it('keeps a disabled item focusable when asked but never activates it', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const wrapper = mount(PopupItem, {
      props: { tone: 'danger', disabled: true, focusableWhenDisabled: true },
      attrs: { onClick },
      slots: { default: 'Archive' },
      attachTo: document.body,
    });
    const item = wrapper.element as HTMLButtonElement;

    expect(item.disabled).toBe(false);
    expect(wrapper.attributes('aria-disabled')).toBe('true');
    expect(wrapper.classes()).toContain(popupClassNames.itemDisabled);

    await user.click(item);
    expect(document.activeElement).toBe(item);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onClick).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  // `preventDefault` гасит и действие по умолчанию: кнопка формы форму не шлёт.
  it('does not submit the form from a focusable disabled item', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    const form = document.createElement('form');
    form.addEventListener('submit', onSubmit);
    document.body.append(form);
    const wrapper = mount(PopupItem, {
      props: { type: 'submit', disabled: true, focusableWhenDisabled: true },
      slots: { default: 'Save' },
      attachTo: form,
    });

    await user.click(wrapper.element);

    expect(onSubmit).not.toHaveBeenCalled();
    wrapper.unmount();
    form.remove();
  });

  // Остальные случаи не меняются: включённый пункт выбирается как раньше.
  it('lets an enabled item that may stay focusable handle the click', async () => {
    const onClick = vi.fn();
    const wrapper = mount(PopupItem, {
      props: { focusableWhenDisabled: true },
      attrs: { onClick },
      slots: { default: 'Rename' },
    });

    await wrapper.trigger('click');

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(wrapper.attributes('aria-disabled')).toBeUndefined();
  });

  it('merges the consumer class onto the item, keeping it last', () => {
    const wrapper = mount(PopupItem, {
      attrs: { class: 'wide-item' },
      slots: { default: 'Rename' },
    });

    expect(wrapper.attributes('class')).toBe(
      `${popupClassNames.item} ${popupClassNames.itemNormal} wide-item`,
    );
  });
});
