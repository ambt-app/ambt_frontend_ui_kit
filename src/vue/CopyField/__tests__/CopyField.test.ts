import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COPY_FEEDBACK_MS, copyFieldClassNames } from '../../../core';
import CopyField from '../CopyField.vue';

enableAutoUnmount(afterEach);

const TOKEN = 'ambt_pat_6V3QK7RZTW2MJXN4HF7PBDC5YAGQRM2KD';
const NOTICE = 'Буфер обмена недоступен. Скопируйте токен вручную — второй раз он не покажется.';

const labels = {
  label: 'Токен',
  copyLabel: 'Копировать',
  copiedLabel: 'Скопировано',
  copyAriaLabel: 'Копировать токен',
  copiedAriaLabel: 'Токен скопирован',
};

const setClipboard = (value: unknown): void => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
};

const mountField = (props: Record<string, unknown> = {}) =>
  mount(CopyField, { props: { ...labels, value: TOKEN, ...props }, attachTo: document.body });

describe('CopyField (vue)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    setClipboard(undefined);
    window.getSelection()?.removeAllRanges();
  });

  // K-34: значение только для чтения, названное подписью, и «Копировать» рядом.
  it('shows the value as a read-only textbox named by the label', () => {
    const wrapper = mountField();

    const value = wrapper.get('[role="textbox"]');
    const label = wrapper.get(`.${copyFieldClassNames.label}`);
    expect(label.text()).toBe('Токен');
    expect(value.attributes('aria-labelledby')).toBe(label.attributes('id'));
    expect(value.attributes('aria-readonly')).toBe('true');
    expect(value.text()).toBe(TOKEN);
    const button = wrapper.get('button');
    expect(button.attributes('aria-label')).toBe('Копировать токен');
    expect(button.text()).toBe('Копировать');
  });

  // K-34: «Скопировано» с галочкой --ok держится 2 секунды.
  it('copies the value and says so for two seconds', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const wrapper = mountField();

    await wrapper.get('button').trigger('click');
    await flushPromises();

    expect(writeText).toHaveBeenCalledWith(TOKEN);
    expect(wrapper.emitted('copyResult')).toEqual([['copied']]);
    const button = wrapper.get('button');
    expect(button.attributes('aria-label')).toBe('Токен скопирован');
    expect(button.text()).toBe('Скопировано');
    expect(button.classes()).toContain(copyFieldClassNames.buttonCopied);
    expect(wrapper.get('[role="status"]').text()).toBe('Токен скопирован');

    vi.advanceTimersByTime(COPY_FEEDBACK_MS);
    await flushPromises();
    expect(wrapper.get('button').attributes('aria-label')).toBe('Копировать токен');
    expect(wrapper.get('[role="status"]').text()).toBe('');
  });

  // NF-13.17: буфер недоступен — строка над полем, значение в фокусе и выделено.
  it('selects the value and shows the notice when the clipboard fails', async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new DOMException('denied')) });
    const wrapper = mountField({ clipboardErrorText: NOTICE });
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);

    await wrapper.get('button').trigger('click');
    await flushPromises();

    expect(wrapper.emitted('copyResult')).toEqual([['failed']]);
    expect(wrapper.get('[role="alert"]').text()).toBe(NOTICE);
    expect(document.activeElement).toBe(wrapper.get('[role="textbox"]').element);
    expect(window.getSelection()?.toString()).toBe(TOKEN);
    expect(wrapper.classes()).toContain(copyFieldClassNames.failed);
  });

  it('only selects without a notice text', async () => {
    setClipboard(undefined);
    const wrapper = mountField({ label: 'Адрес MCP-сервера', value: 'https://ambt.app/api/mcp' });

    await wrapper.get('button').trigger('click');
    await flushPromises();

    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(window.getSelection()?.toString()).toBe('https://ambt.app/api/mcp');
  });

  it('returns to rest for a new value', async () => {
    setClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    const wrapper = mountField();
    await wrapper.get('button').trigger('click');
    await flushPromises();

    await wrapper.setProps({ value: 'ambt_pat_OTHER' });

    expect(wrapper.get('button').attributes('aria-label')).toBe('Копировать токен');
  });

  it('passes the class to the root', () => {
    const wrapper = mount(CopyField, { props: { value: TOKEN }, attrs: { class: 'extra' } });

    expect(wrapper.classes()).toEqual(expect.arrayContaining([copyFieldClassNames.root, 'extra']));
    // Умолчания — английские: подписи передаёт потребитель из своего i18n.
    expect(wrapper.get('button').attributes('aria-label')).toBe('Copy');
  });
});
