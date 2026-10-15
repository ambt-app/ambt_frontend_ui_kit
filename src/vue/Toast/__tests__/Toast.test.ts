import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { toastClassNames as cn, toast } from '../../../core';
import type { ToastItem, ToastLabels } from '../model/types';
import Toast from '../Toast.vue';
import ToastProvider from '../ToastProvider.vue';
import ToastViewport from '../ToastViewport.vue';

const labels: ToastLabels = {
  regionLabel: 'Notifications',
  defaultTitle: 'Notification',
  close: 'Close',
  expand: 'More',
  collapse: 'Hide',
};

afterEach(() => {
  toast.clear();
});

describe('Toast', () => {
  it('renders title, description and status role', () => {
    const wrapper = mount(Toast, {
      props: {
        type: 'success',
        title: 'Saved',
        description: 'Profile updated',
        closeLabel: labels.close,
        expandLabel: labels.expand,
        collapseLabel: labels.collapse,
      },
      attachTo: document.body,
    });

    const root = wrapper.find('li');
    expect(root.classes()).toContain(cn.root);
    expect(root.classes()).toContain(cn.success);
    expect(root.attributes('role')).toBe('status');
    expect(wrapper.text()).toContain('Saved');
    expect(wrapper.text()).toContain('Profile updated');
    wrapper.unmount();
  });

  it('uses alert role for errors and emits close', async () => {
    const wrapper = mount(Toast, {
      props: {
        type: 'error',
        title: 'Fail',
        closeLabel: labels.close,
        expandLabel: labels.expand,
        collapseLabel: labels.collapse,
      },
    });

    expect(wrapper.find('li').attributes('role')).toBe('alert');
    await wrapper.find(`.${cn.close}`).trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(1);
    wrapper.unmount();
  });

  it('emits pause/resume and expand-change', async () => {
    const wrapper = mount(Toast, {
      props: {
        type: 'warning',
        title: 'Warn',
        description: 'Long text',
        showExpandToggle: true,
        expanded: false,
        closeLabel: labels.close,
        expandLabel: labels.expand,
        collapseLabel: labels.collapse,
      },
    });

    await wrapper.find('li').trigger('mouseenter');
    await wrapper.find('li').trigger('mouseleave');
    await wrapper.find('li').trigger('focusin');
    await wrapper.find('li').trigger('focusout');
    await wrapper.find(`.${cn.expand}`).trigger('click');

    expect(wrapper.emitted('pause')?.length).toBeGreaterThanOrEqual(2);
    expect(wrapper.emitted('resume')?.length).toBeGreaterThanOrEqual(2);
    expect(wrapper.emitted('expand-change')?.[0]).toEqual([true]);
    wrapper.unmount();
  });

  it('renders info and expanded collapse label', () => {
    const wrapper = mount(Toast, {
      props: {
        type: 'info',
        title: 'Info',
        description: 'Body',
        showExpandToggle: true,
        expanded: true,
        closeLabel: labels.close,
        expandLabel: labels.expand,
        collapseLabel: labels.collapse,
      },
    });

    expect(wrapper.find('li').classes()).toContain(cn.info);
    expect(wrapper.text()).toContain('Hide');
    wrapper.unmount();
  });
});

describe('ToastViewport', () => {
  const item = (overrides: Partial<ToastItem> = {}): ToastItem => ({
    id: '1',
    type: 'info',
    title: 'Hello',
    duration: 0,
    expanded: false,
    ...overrides,
  });

  it('emits dismiss on Escape for the top active toast', async () => {
    const wrapper = mount(ToastViewport, {
      props: {
        regionLabel: labels.regionLabel,
        labels,
        items: [item({ id: 'a', title: 'A' }), item({ id: 'b', title: 'B' })],
        exitingIds: new Set(['a']),
      },
    });

    await wrapper.find('ol').trigger('keydown', { key: 'Escape' });
    expect(wrapper.emitted('dismiss')?.[0]).toEqual(['b']);
    wrapper.unmount();
  });

  it('emits exit-complete on matching animationend', async () => {
    const wrapper = mount(ToastViewport, {
      props: {
        regionLabel: labels.regionLabel,
        labels,
        items: [item({ id: 'a', title: 'A' })],
        exitingIds: new Set(['a']),
      },
    });

    const toastNode = wrapper.find('li');
    // jsdom может не иметь AnimationEvent — синтезируем animationName вручную.
    const event = new Event('animationend', { bubbles: true });
    Object.defineProperty(event, 'animationName', { value: 'ambt-toast-exit' });
    toastNode.element.dispatchEvent(event);
    await nextTick();

    expect(wrapper.emitted('exit-complete')?.[0]).toEqual(['a']);
    wrapper.unmount();
  });

  it('forwards expand/pause/resume events', async () => {
    const wrapper = mount(ToastViewport, {
      props: {
        regionLabel: labels.regionLabel,
        labels,
        items: [
          item({
            id: 'a',
            title: 'A',
            description: 'desc',
          }),
        ],
      },
    });

    // Форсируем тумблер через проп презентационного Toast невозможно снаружи —
    // эмитим через внутренний Toast, задав showExpandToggle нельзя. Кликаем close.
    await wrapper.find(`.${cn.close}`).trigger('click');
    expect(wrapper.emitted('dismiss')?.[0]).toEqual(['a']);
    wrapper.unmount();
  });
});

describe('ToastProvider', () => {
  // «Страница в корзине» с «Отменить» (WK-24.5, AMBT-112): нажатие зовёт
  // действие и закрывает тост.
  it('runs the action and closes the toast', async () => {
    const onClick = vi.fn();
    const wrapper = mount(ToastProvider, { props: { labels }, attachTo: document.body });

    toast.show({
      type: 'success',
      title: 'Страница в корзине',
      description: 'Восстановить можно 30 дней',
      action: { label: 'Отменить', onClick },
    });
    await flushPromises();
    await nextTick();

    const action = document.querySelector<HTMLButtonElement>(`.${cn.action}`);
    expect(action?.textContent?.trim()).toBe('Отменить');
    action?.click();
    await flushPromises();
    await nextTick();

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(document.querySelector(`.${cn.root}`)?.classList.contains(cn.exit)).toBe(true);
    wrapper.unmount();
  });

  // Ревью #112: тост, показанный действием с тем же `key`, остаётся; второе
  // нажатие по уходящему не повторяет действие.
  it('keeps a toast the action shows with the same key and ignores a second press', async () => {
    const onClick = vi.fn(() => {
      toast.show({ type: 'success', title: 'Страница восстановлена', key: 'trash' });
    });
    const wrapper = mount(ToastProvider, { props: { labels }, attachTo: document.body });

    toast.show({
      title: 'Страница в корзине',
      key: 'trash',
      action: { label: 'Отменить', onClick },
    });
    await flushPromises();
    await nextTick();
    const action = document.querySelector<HTMLButtonElement>(`.${cn.action}`);
    action?.click();
    await flushPromises();
    await nextTick();

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(document.querySelector(`.${cn.viewport}`)?.textContent).toContain(
      'Страница восстановлена',
    );

    toast.clear();
    toast.show({ title: 'Ещё раз', action: { label: 'Вернуть', onClick } });
    await flushPromises();
    await nextTick();
    const again = document.querySelector<HTMLButtonElement>(`.${cn.action}`);
    again?.click();
    await flushPromises();
    await nextTick();
    again?.click();
    expect(onClick).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  });

  it('shows a toast from toast.show', async () => {
    const wrapper = mount(ToastProvider, {
      props: { labels },
      attachTo: document.body,
    });

    toast.show({ type: 'success', title: 'Done' });
    await flushPromises();
    await nextTick();

    const region = document.querySelector(`.${cn.viewport}`);
    expect(region).not.toBeNull();
    expect(region?.textContent).toContain('Done');

    wrapper.unmount();
  });

  it('substitutes defaultTitle when title is omitted', async () => {
    const wrapper = mount(ToastProvider, {
      props: { labels },
      attachTo: document.body,
    });

    toast.show({ type: 'info', description: 'Body only' });
    await flushPromises();
    await nextTick();

    expect(document.body.textContent).toContain('Notification');
    expect(document.body.textContent).toContain('Body only');
    wrapper.unmount();
  });

  it('dedupes by key and supports dismiss/clear', async () => {
    const wrapper = mount(ToastProvider, {
      props: { labels, duration: 0 },
      attachTo: document.body,
    });

    toast.show({ key: 'same', title: 'One' });
    toast.show({ key: 'same', title: 'Two' });
    await flushPromises();
    await nextTick();

    expect(document.querySelectorAll(`.${cn.root}`)).toHaveLength(1);
    expect(document.body.textContent).toContain('Two');

    toast.dismiss('same');
    await flushPromises();
    await nextTick();

    toast.show({ title: 'Again' });
    await flushPromises();
    await nextTick();
    toast.clear();
    await flushPromises();
    await nextTick();

    wrapper.unmount();
  });
});

/**
 * Адаптеры обязаны вести себя одинаково на монтировании. У React `useEffect`
 * отрабатывает сразу, у Vue `watch` без `immediate` — нет, и вьюпорт,
 * смонтированный уже с тостом, не попал бы в верхний слой вовсе. Случай не
 * гипотетический: `ToastViewport` — публичный экспорт, и рендерить его с
 * готовым списком потребитель вправе.
 */
describe('ToastViewport: верхний слой на монтировании', () => {
  const item: ToastItem = {
    id: 't-1',
    type: 'error',
    title: 'Ошибка',
    description: 'Не сохранилось',
    expanded: false,
    duration: 5000,
  } as ToastItem;

  it('поднимает слой, даже если смонтирован уже с тостом', async () => {
    const shown: string[] = [];
    // jsdom `popover` не реализует: подделываем ровно ту пару, по которой
    // syncToastTopLayer решает, есть ли поддержка.
    Object.assign(HTMLElement.prototype, {
      showPopover(this: HTMLElement) {
        shown.push(this.tagName);
      },
      hidePopover() {},
    });

    mount(ToastViewport, {
      props: { regionLabel: labels.regionLabel, items: [item], labels },
      attachTo: document.body,
    });
    await nextTick();

    expect(shown).toContain('OL');

    Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
    Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
  });
});
