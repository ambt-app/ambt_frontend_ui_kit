import userEvent from '@testing-library/user-event';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { selectClassNames, sheetClassNames } from '../../../core';
import Select from '../Select.vue';

/**
 * Подписанный выход из своего листа `Select` (K-09, ADR-061 решение 7) — как в
 * React-адаптере.
 */

const options = [
  { value: 'a', label: 'Аня' },
  { value: 'b', label: 'Борис' },
];

const exitOf = (): HTMLButtonElement | null =>
  document.querySelector<HTMLButtonElement>(`.${sheetClassNames.exit}`);

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = '';
});

describe('Select sheet exit (vue)', () => {
  it('closes the sheet of a multiple choice and returns the focus to the field', async () => {
    const user = userEvent.setup();
    const wrapper = mount(Select, {
      props: {
        label: 'Участники',
        variant: 'multi',
        presentation: 'sheet',
        closeLabel: 'Закрыть',
        options,
      },
      attachTo: document.body,
    });
    const field = document.querySelector('[role="combobox"]') as HTMLElement;

    await user.click(field);
    await flushPromises();
    const exit = exitOf() as HTMLButtonElement;
    expect(exit.getAttribute('aria-label')).toBe('Закрыть');
    expect(exit.previousElementSibling?.classList).toContain('ambt-action-sheet__title');

    await user.click(exit);
    await flushPromises();

    expect(document.querySelector(`.${selectClassNames.sheet}`)).toBeNull();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
    expect(document.activeElement).toBe(field);
  });

  it('falls back to the English label', async () => {
    const user = userEvent.setup();
    mount(Select, {
      props: { label: 'Участники', presentation: 'sheet', options },
      attachTo: document.body,
    });

    await user.click(document.querySelector('[role="combobox"]') as HTMLElement);
    await flushPromises();

    expect(exitOf()?.getAttribute('aria-label')).toBe('Close');
  });

  it('draws no exit in the panel nor when embedded', async () => {
    const user = userEvent.setup();
    const panel = mount(Select, {
      props: { label: 'Участники', presentation: 'panel', options },
      attachTo: document.body,
    });
    await user.click(document.querySelector('[role="combobox"]') as HTMLElement);
    await flushPromises();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    expect(exitOf()).toBeNull();
    panel.unmount();

    mount(Select, {
      props: { embedded: true, 'aria-label': 'Участники', options },
      attachTo: document.body,
    });
    expect(exitOf()).toBeNull();
  });

  // Tab с выхода — как с поля: лист закрывается, а не остаётся под фокусом,
  // ушедшим под затемнение.
  it('closes the sheet on Tab from the exit', async () => {
    const user = userEvent.setup();
    mount(Select, {
      props: { label: 'Участники', variant: 'multi', presentation: 'sheet', options },
      attachTo: document.body,
    });
    await user.click(document.querySelector('[role="combobox"]') as HTMLElement);
    await flushPromises();
    exitOf()?.focus();

    await user.tab();
    await flushPromises();

    expect(document.querySelector(`.${selectClassNames.sheet}`)).toBeNull();
  });
});
