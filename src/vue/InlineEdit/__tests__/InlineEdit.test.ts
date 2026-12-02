import userEvent from '@testing-library/user-event';
import { DOMWrapper, enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, type PropType, ref } from 'vue';
import { inlineEditClassNames } from '../../../core';
import Drawer from '../../Drawer/Drawer.vue';
import InlineEdit from '../InlineEdit.vue';
import type { InlineEditProps } from '../model/types';

// Шторка переносит слой в `body` (`Teleport`, AMBT-327): её содержимое не в
// поддереве `wrapper`, искать его — по документу.
const drawerPage = () => new DOMWrapper(document.body);

enableAutoUnmount(afterEach);

const TITLE = 'Починить импорт CSV';
const EDIT_TITLE = 'Нажмите, чтобы изменить название';

type Extra = Partial<Omit<InlineEditProps, 'modelValue' | 'editing'>>;

/** Потребитель в миниатюре: держит черновик и режим через `v-model`, как карточка задачи. */
const Harness = defineComponent({
  props: {
    initialValue: { type: String, default: TITLE },
    initialEditing: { type: Boolean, default: false },
    extra: { type: Object as PropType<Extra>, default: () => ({}) },
  },
  setup(props) {
    const value = ref(props.initialValue);
    const editing = ref(props.initialEditing);
    return () =>
      h(InlineEdit, {
        ...props.extra,
        modelValue: value.value,
        editing: editing.value,
        'onUpdate:modelValue': (next: string) => {
          value.value = next;
        },
        'onUpdate:editing': (next: boolean) => {
          editing.value = next;
        },
      });
  },
});

const mountHarness = (
  options: { initialValue?: string; initialEditing?: boolean } & Extra = {},
) => {
  const { initialValue, initialEditing, ...extra } = options;
  const wrapper = mount(Harness, {
    props: { initialValue, initialEditing, extra },
    attachTo: document.body,
  });
  const inner = () => wrapper.findComponent(InlineEdit);
  return { wrapper, inner };
};

const valueEvents = (inner: ReturnType<typeof mountHarness>['inner']) =>
  (inner().emitted('update:modelValue') ?? []).map(([value]) => value);
const editingEvents = (inner: ReturnType<typeof mountHarness>['inner']) =>
  (inner().emitted('update:editing') ?? []).map(([editing]) => editing);

describe('InlineEdit (vue)', () => {
  describe('at rest', () => {
    // Покой — кнопка, а не `div` прототипа (:1099): её достать с клавиатуры.
    it('is a button named by the visible value and described by the edit label', () => {
      const { wrapper } = mountHarness({ editLabel: EDIT_TITLE });
      const trigger = wrapper.get('button');

      expect(trigger.element.textContent).toBe(TITLE);
      expect(trigger.element).toHaveAccessibleName(TITLE);
      expect(trigger.attributes('title')).toBe(EDIT_TITLE);
      expect(trigger.element).toHaveAccessibleDescription(EDIT_TITLE);
      // Описание — связью, а не одним `title`: jsdom, как и часть скринридеров, берёт
      // `title` запасным описанием, и без этой проверки пропажа связи прошла бы молча.
      const description = document.getElementById(trigger.attributes('aria-describedby') ?? '');
      expect(description).toHaveTextContent(EDIT_TITLE);
    });

    it('shows the empty text for an empty value', () => {
      const { wrapper } = mountHarness({
        initialValue: '',
        variant: 'body',
        multiline: true,
        emptyText: 'Описание не заполнено',
      });

      expect(wrapper.get('button').text()).toBe('Описание не заполнено');
      expect(wrapper.classes()).toContain(inlineEditClassNames.empty);
    });

    // Имя пустой кнопке даёт `title`: описание той же строкой прочлось бы дважды.
    it('names a trigger without visible text by the edit label', () => {
      const { wrapper } = mountHarness({
        initialValue: '',
        editLabel: 'Нажмите, чтобы изменить описание',
      });

      expect(wrapper.get('button').element).toHaveAccessibleName(
        'Нажмите, чтобы изменить описание',
      );
    });

    // Кнопка без текста — одни поля и рамка, 8px: мышью её не найти.
    it('falls back to the placeholder for an empty value without an empty text', () => {
      const { wrapper } = mountHarness({ initialValue: '', placeholder: 'Название задачи' });

      expect(wrapper.get('button').text()).toBe('Название задачи');
      expect(wrapper.classes()).toContain(inlineEditClassNames.empty);
    });

    it('merges the consumer class onto the root', () => {
      const wrapper = mount(InlineEdit, {
        props: { modelValue: TITLE, editing: false },
        attrs: { class: 'task-title' },
      });

      expect(wrapper.classes()).toContain(inlineEditClassNames.root);
      expect(wrapper.classes()).toContain('task-title');
    });

    // Архив: только текст, `editing` ничего не открывает.
    it('renders plain text when read-only', () => {
      const { wrapper } = mountHarness({ readOnly: true, initialEditing: true });

      expect(wrapper.get(`.${inlineEditClassNames.text}`).text()).toBe(TITLE);
      expect(wrapper.find('button').exists()).toBe(false);
      expect(wrapper.find('input').exists()).toBe(false);
    });
  });

  describe('entering', () => {
    // Прототип :2066: фокус и каретка в конец.
    it('opens the field on click with the caret at the end', async () => {
      // Vue пишет значение свойством `value`, и jsdom на этом сам ставит каретку в
      // конец — по одной позиции работу компонента не видно, поэтому смотрим и вызов.
      const placeCaret = vi.spyOn(HTMLTextAreaElement.prototype, 'setSelectionRange');
      const { wrapper, inner } = mountHarness({ variant: 'body', multiline: true });

      await wrapper.get('button').trigger('click');
      const field = wrapper.get('textarea').element;

      expect(editingEvents(inner)).toEqual([true]);
      expect(document.activeElement).toBe(field);
      expect(placeCaret).toHaveBeenCalledWith(TITLE.length, TITLE.length);
      expect(field.selectionStart).toBe(TITLE.length);
      expect(field.selectionEnd).toBe(TITLE.length);
    });

    it('focuses a field that mounts already editing', () => {
      const { wrapper } = mountHarness({ initialEditing: true });

      expect(document.activeElement).toBe(wrapper.get('input').element);
    });

    // Покой — кнопка, а не `div` прототипа (:1099): Tab до неё доходит, Enter её жмёт.
    it('opens the field from the keyboard', async () => {
      const user = userEvent.setup();
      const { wrapper } = mountHarness();

      await user.tab();
      await user.keyboard('{Enter}');
      await nextTick();

      expect(document.activeElement).toBe(wrapper.get('input').element);
    });

    it('shows the hint only while editing and describes the field with it', async () => {
      const hint = '⌘↵ сохранить · Esc отменить';
      const { wrapper } = mountHarness({ variant: 'body', multiline: true, hint });

      expect(wrapper.text()).not.toContain(hint);

      await wrapper.get('button').trigger('click');

      expect(wrapper.get('textarea').element).toHaveAccessibleDescription(hint);
    });
  });

  describe('editing', () => {
    it('reports every keystroke', async () => {
      const { wrapper, inner } = mountHarness({ initialEditing: true });

      await wrapper.get('input').setValue(`${TITLE}!`);
      await wrapper.get('input').setValue(`${TITLE}!!`);

      expect(valueEvents(inner)).toEqual([`${TITLE}!`, `${TITLE}!!`]);
    });

    // Выход без правки: значение то же — наружу оно не уходит, закрывается только поле.
    it.each(['Enter', 'Escape'])('does not report an unchanged value on %s', async (key) => {
      const { wrapper, inner } = mountHarness({ initialEditing: true });

      await wrapper.get('input').trigger('keydown', { key });

      expect(editingEvents(inner)).toEqual([false]);
      expect(valueEvents(inner)).toEqual([]);
    });

    // Без `fieldLabel` поле называл бы только `placeholder`, а без него — никто.
    it('names the field by the field label', () => {
      const { wrapper } = mountHarness({ initialEditing: true, fieldLabel: 'Название задачи' });

      expect(wrapper.get('input').element).toHaveAccessibleName('Название задачи');
    });

    // Прототип :2683.
    it('commits a single-line field on Enter and returns the focus to the trigger', async () => {
      const { wrapper, inner } = mountHarness({ initialEditing: true });

      await wrapper.get('input').setValue(`${TITLE} с BOM`);
      await wrapper.get('input').trigger('keydown', { key: 'Enter' });

      expect(editingEvents(inner)).toEqual([false]);
      expect(wrapper.get('button').text()).toBe(`${TITLE} с BOM`);
      expect(document.activeElement).toBe(wrapper.get('button').element);
    });

    // Прототип :2683; `defaultPrevented` — контракт кита: шторка такой Esc пропускает.
    it('cancels on Escape back to the snapshot and marks the key as handled', async () => {
      const { wrapper, inner } = mountHarness({ initialEditing: true });
      await wrapper.get('input').setValue(`${TITLE} черновик`);

      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      wrapper.get('input').element.dispatchEvent(event);
      await nextTick();

      expect(event.defaultPrevented).toBe(true);
      expect(valueEvents(inner).at(-1)).toBe(TITLE);
      expect(document.activeElement).toBe(wrapper.get('button').element);
    });

    it('keeps the drawer open on the Escape it handled', async () => {
      const wrapper = mount(Drawer, {
        props: { open: true, title: 'Задача', closeLabel: 'Закрыть' },
        slots: { default: () => h(Harness) },
        attachTo: document.body,
      });
      await nextTick();
      await drawerPage().get(`.${inlineEditClassNames.trigger}`).trigger('click');

      await drawerPage().get('input').trigger('keydown', { key: 'Escape' });
      expect(drawerPage().find('input').exists()).toBe(false);
      expect(wrapper.emitted('close')).toBeUndefined();

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await nextTick();
      expect(wrapper.emitted('close')).toHaveLength(1);
    });

    // Прототип :2682. Фокус остаётся там, куда его увели: плашка, поповер.
    it('commits on blur without taking the focus back', async () => {
      const outside = document.createElement('button');
      document.body.append(outside);
      const { wrapper, inner } = mountHarness({ initialEditing: true });
      await wrapper.get('input').setValue(`${TITLE}!`);

      outside.focus();
      await nextTick();

      expect(editingEvents(inner)).toEqual([false]);
      expect(wrapper.get('button').text()).toBe(`${TITLE}!`);
      expect(document.activeElement).toBe(outside);
      outside.remove();
    });

    // Флаг выхода сбрасывается на входе: иначе вторая правка уходом фокуса не фиксировалась бы.
    it('commits on blur in a later editing session too', async () => {
      const outside = document.createElement('button');
      document.body.append(outside);
      const { wrapper } = mountHarness({ initialEditing: true });
      await wrapper.get('input').trigger('keydown', { key: 'Enter' });
      await wrapper.get('button').trigger('click');
      await wrapper.get('input').setValue(`${TITLE}!`);

      outside.focus();
      await nextTick();

      expect(wrapper.find('input').exists()).toBe(false);
      expect(wrapper.get('button').text()).toBe(`${TITLE}!`);
      outside.remove();
    });

    // Прототип :2682: пустой заголовок не сохраняется.
    it('reverts an emptied required value to the snapshot', async () => {
      const { wrapper, inner } = mountHarness({ initialEditing: true, required: true });

      await wrapper.get('input').setValue('   ');
      await wrapper.get('input').trigger('keydown', { key: 'Enter' });

      expect(valueEvents(inner).at(-1)).toBe(TITLE);
      expect(wrapper.get('button').text()).toBe(TITLE);
    });

    it('keeps an emptied value that is not required', async () => {
      const { wrapper } = mountHarness({ initialEditing: true, emptyText: 'Без названия' });

      await wrapper.get('input').setValue('');
      await wrapper.get('input').trigger('keydown', { key: 'Enter' });

      expect(wrapper.get('button').text()).toBe('Без названия');
    });

    it('keeps a non-empty value as typed, without trimming', async () => {
      const { wrapper, inner } = mountHarness({ initialEditing: true, required: true });

      await wrapper.get('input').setValue(`${TITLE}  `);
      await wrapper.get('input').trigger('keydown', { key: 'Enter' });

      expect(valueEvents(inner).at(-1)).toBe(`${TITLE}  `);
    });

    // Прототип :2684: простой Enter в описании — перенос строки.
    it('leaves a plain Enter to a multiline field', async () => {
      const { wrapper, inner } = mountHarness({
        initialEditing: true,
        variant: 'body',
        multiline: true,
      });

      await wrapper.get('textarea').trigger('keydown', { key: 'Enter' });

      expect(wrapper.find('textarea').exists()).toBe(true);
      expect(editingEvents(inner)).toEqual([]);
    });

    it.each([
      ['Cmd', { metaKey: true }],
      ['Ctrl', { ctrlKey: true }],
    ])('commits a multiline field on %s+Enter', async (_, modifier) => {
      const { wrapper } = mountHarness({ initialEditing: true, variant: 'body', multiline: true });

      await wrapper.get('textarea').trigger('keydown', { key: 'Enter', ...modifier });

      expect(wrapper.find('textarea').exists()).toBe(false);
      expect(document.activeElement).toBe(wrapper.get('button').element);
    });

    it.each([
      ['a running composition', { isComposing: true }],
      ['the Safari confirmation', { keyCode: 229 }],
    ])('leaves Enter of %s to the IME', async (_, init) => {
      const { wrapper } = mountHarness({ initialEditing: true });

      const event = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
        ...init,
      });
      wrapper.get('input').element.dispatchEvent(event);
      await nextTick();

      expect(event.defaultPrevented).toBe(false);
      expect(wrapper.find('input').exists()).toBe(true);
    });

    // Снимок — значение на входе в правку (прототип :2678), а не на монтировании.
    it('takes the snapshot when editing starts', async () => {
      const wrapper = mount(InlineEdit, {
        props: { modelValue: 'Было', editing: false },
        attachTo: document.body,
      });

      await wrapper.setProps({ modelValue: 'На входе' });
      await wrapper.setProps({ editing: true });
      await wrapper.setProps({ modelValue: 'Набрано' });
      await wrapper.get('input').trigger('keydown', { key: 'Escape' });

      expect(wrapper.emitted('update:modelValue')).toEqual([['На входе']]);
    });

    // Поле снимают, пока оно в фокусе, и часть браузеров отдаёт на это `blur`.
    it('ignores the blur of a field it has already left', async () => {
      const wrapper = mount(InlineEdit, {
        props: { modelValue: 'На входе', editing: true },
        attachTo: document.body,
      });
      await wrapper.setProps({ modelValue: 'Набрано' });
      const field = wrapper.get('input');

      await field.trigger('keydown', { key: 'Escape' });
      await field.trigger('blur');

      expect(wrapper.emitted('update:editing')).toEqual([[false]]);
      expect(wrapper.emitted('update:modelValue')).toEqual([['На входе']]);
    });
  });
});
