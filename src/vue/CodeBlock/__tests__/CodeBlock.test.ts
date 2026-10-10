import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COPY_FEEDBACK_MS, codeBlockClassNames } from '../../../core';
import CodeBlock from '../CodeBlock.vue';

enableAutoUnmount(afterEach);

const CLAUDE =
  // biome-ignore lint/suspicious/noTemplateCurlyInString: текст команды для терминала, `${…}` раскрывает оболочка, а не JS
  "claude mcp add --transport http --scope user ambt https://ambt.app/api/mcp --header 'Authorization: Bearer ${AMBT_PAT}'";

const labels = {
  copyLabel: 'Копировать',
  copiedLabel: 'Скопировано',
  copyAriaLabel: 'Копировать команду',
  copiedAriaLabel: 'Команда скопирована',
};

const setClipboard = (value: unknown): void => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
};

describe('CodeBlock (vue)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    setClipboard(undefined);
    window.getSelection()?.removeAllRanges();
  });

  // K-35: шапка с подписью и «Копировать», ниже код как есть, в фокусе с клавиатуры.
  it('shows the caption, the copy button and the code as is', () => {
    const wrapper = mount(CodeBlock, {
      props: { ...labels, caption: 'Терминал', code: CLAUDE },
    });

    const code = wrapper.get('pre');
    const caption = wrapper.get(`.${codeBlockClassNames.caption}`);
    expect(code.classes()).toContain(codeBlockClassNames.code);
    expect(code.text()).toBe(CLAUDE);
    expect(code.attributes('tabindex')).toBe('0');
    expect(caption.text()).toBe('Терминал');
    expect(wrapper.get('button').attributes('aria-label')).toBe('Копировать команду');
  });

  it('copies the code and says so for two seconds', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const wrapper = mount(CodeBlock, { props: { ...labels, code: CLAUDE } });

    await wrapper.get('button').trigger('click');
    await flushPromises();

    expect(writeText).toHaveBeenCalledWith(CLAUDE);
    expect(wrapper.emitted('copyResult')).toEqual([['copied']]);
    expect(wrapper.get('button').attributes('aria-label')).toBe('Команда скопирована');
    expect(wrapper.get('button').classes()).toContain(codeBlockClassNames.buttonCopied);

    vi.advanceTimersByTime(COPY_FEEDBACK_MS);
    await flushPromises();
    expect(wrapper.get('button').attributes('aria-label')).toBe('Копировать команду');
  });

  // Буфер недоступен — код выделен и в фокусе, строки нет (ответ 4 владельца).
  it('selects the code when the clipboard fails', async () => {
    setClipboard(undefined);
    const wrapper = mount(CodeBlock, {
      props: { ...labels, code: CLAUDE },
      attachTo: document.body,
    });

    await wrapper.get('button').trigger('click');
    await flushPromises();

    expect(wrapper.emitted('copyResult')).toEqual([['failed']]);
    expect(document.activeElement).toBe(wrapper.get('pre').element);
    expect(window.getSelection()?.toString()).toBe(CLAUDE);
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });
});
