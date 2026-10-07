import userEvent from '@testing-library/user-event';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { h } from 'vue';
import { sheetClassNames } from '../../../core';
import Select from '../../Select/Select.vue';
import Popover from '../Popover.vue';

/**
 * Подписанный выход из листа поповера (K-09, ADR-061 решение 7) — как в
 * React-адаптере.
 */

const makeAnchor = (): HTMLButtonElement => {
  const anchor = document.createElement('button');
  anchor.type = 'button';
  anchor.textContent = 'Исполнитель';
  document.body.append(anchor);
  return anchor;
};

const exitOf = (): HTMLButtonElement | null =>
  document.querySelector<HTMLButtonElement>(`.${sheetClassNames.exit}`);

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = '';
});

describe('Popover sheet exit (vue)', () => {
  it('names the exit by close-label and asks to close as a tap outside does', async () => {
    const user = userEvent.setup();
    const wrapper = mount(Popover, {
      props: {
        open: true,
        anchor: makeAnchor(),
        width: 280,
        label: 'Исполнитель',
        presentation: 'sheet',
        closeLabel: 'Закрыть',
      },
      slots: { default: () => h('button', { type: 'button' }, 'Аня') },
      attachTo: document.body,
    });
    await flushPromises();

    const exit = exitOf() as HTMLButtonElement;

    expect(exit.getAttribute('aria-label')).toBe('Закрыть');
    expect(exit.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
    await user.click(exit);
    expect(wrapper.emitted('close')).toEqual([['outside']]);
  });

  it('falls back to the English label and draws no exit in the panel', async () => {
    const sheet = mount(Popover, {
      props: {
        open: true,
        anchor: makeAnchor(),
        width: 280,
        label: 'Метка',
        presentation: 'sheet',
      },
      slots: { default: () => h('span', 'Метки') },
      attachTo: document.body,
    });
    await flushPromises();
    expect(exitOf()?.getAttribute('aria-label')).toBe('Close');
    sheet.unmount();

    mount(Popover, {
      props: {
        open: true,
        anchor: makeAnchor(),
        width: 280,
        label: 'Метка',
        presentation: 'panel',
      },
      slots: { default: () => h('span', 'Метки') },
      attachTo: document.body,
    });
    await flushPromises();
    expect(exitOf()).toBeNull();
  });

  // Встроенный список выход берёт у поповера: в листе он один.
  it('keeps a single exit for an embedded select in the sheet', async () => {
    mount(Popover, {
      props: {
        open: true,
        anchor: makeAnchor(),
        width: 280,
        label: 'Исполнитель',
        presentation: 'sheet',
      },
      slots: {
        default: () =>
          h(Select, {
            embedded: true,
            'aria-label': 'Исполнитель',
            closeLabel: 'Не тот выход',
            options: [{ value: 'anya', label: 'Аня' }],
          }),
      },
      attachTo: document.body,
    });
    await flushPromises();

    expect(document.querySelectorAll(`.${sheetClassNames.exit}`)).toHaveLength(1);
    expect(document.querySelector('[aria-label="Не тот выход"]')).toBeNull();
  });

  // Смена вида снимает выход вместе с фокусом — фокус ставится заново, в панель.
  it('puts the focus back into the panel when the sheet with the focused exit becomes a panel', async () => {
    const wrapper = mount(Popover, {
      props: {
        open: true,
        anchor: makeAnchor(),
        width: 280,
        label: 'Исполнитель',
        presentation: 'sheet',
      },
      slots: { default: () => h('button', { type: 'button' }, 'Аня') },
      attachTo: document.body,
    });
    await flushPromises();
    exitOf()?.focus();

    await wrapper.setProps({ presentation: 'panel' });
    await flushPromises();

    expect(document.activeElement).toBe(document.querySelector('[role="dialog"]'));
  });
});
