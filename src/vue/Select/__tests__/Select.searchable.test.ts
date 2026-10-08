import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import type { SelectOption } from '../../../core';
import Select from '../Select.vue';

/**
 * Встроенный список без строки поиска (`searchable: false`) — как в
 * React-адаптере: фокус, имя и активный пункт держит сам listbox.
 */

const types: SelectOption[] = [
  { value: 'epic', label: 'Эпик', disabled: true, hint: 'У задачи 3 подзадачи' },
  { value: 'story', label: 'История' },
  { value: 'task', label: 'Задача' },
  { value: 'bug', label: 'Баг' },
];

const listbox = (): HTMLElement => document.querySelector('[role="listbox"]') as HTMLElement;

const activeLabel = (list: HTMLElement): string | null => {
  const id = list.getAttribute('aria-activedescendant');
  return id ? (document.getElementById(id)?.textContent?.trim() ?? null) : null;
};

const press = async (key: string) => {
  listbox().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  await flushPromises();
};

const mountList = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(Select, {
    props: { embedded: true, searchable: false, options: types, modelValue: 'task', ...props },
    attrs: { 'aria-label': 'Тип' },
    attachTo: document.body,
  });
  await flushPromises();
  return wrapper;
};

enableAutoUnmount(afterEach);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Select searchable: false (vue)', () => {
  it('renders no search line and puts name and focus on the listbox', async () => {
    await mountList();

    expect(document.querySelector('[role="combobox"]')).toBeNull();
    const list = listbox();
    expect(list.getAttribute('aria-label')).toBe('Тип');
    expect(list.getAttribute('tabindex')).toBe('0');
    expect(document.activeElement).toBe(list);
  });

  it('starts on the selected option and moves past disabled ones', async () => {
    await mountList({ modelValue: 'story' });

    expect(activeLabel(listbox())).toBe('История');
    await press('ArrowDown');
    expect(activeLabel(listbox())).toBe('Задача');
    await press('ArrowUp');
    await press('ArrowUp');
    expect(activeLabel(listbox())).toBe('Баг');
  });

  it('selects with Enter and Space and reports closing', async () => {
    const wrapper = await mountList();

    await press('ArrowDown');
    await press('Enter');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['bug']);
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);

    // Значение управляемое и осталось «Задачей», активный — «Баг»: две стрелки
    // вверх — «История».
    await press('ArrowUp');
    await press('ArrowUp');
    await press(' ');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['story']);
  });

  it('reports closing on Escape', async () => {
    const wrapper = await mountList({ 'onUpdate:open': () => undefined });

    await press('Escape');
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
  });

  // В поповере фокус до щелчка мог стоять на панели: щелчок по пункту обязан
  // вернуть клавиатуру списку, а не оставить её снаружи.
  it('takes focus back on a press inside the list', async () => {
    await mountList();
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();

    const option = document.querySelector('[role="option"][id$="-option-bug"]') as HTMLElement;
    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    await flushPromises();

    expect(document.activeElement).toBe(listbox());
  });

  it('keeps a disabled list out of the tab order and without autofocus', async () => {
    await mountList({ disabled: true });
    const list = listbox();

    expect(list.hasAttribute('tabindex')).toBe(false);
    expect(list.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).not.toBe(list);
  });

  it('keeps the search line by default', async () => {
    await mountList({ searchable: undefined });

    const search = document.querySelector('[role="combobox"]');
    expect(search).not.toBeNull();
    expect(document.activeElement).toBe(search);
    expect(listbox().hasAttribute('tabindex')).toBe(false);
  });
});
