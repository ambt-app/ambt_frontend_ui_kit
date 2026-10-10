import type { Meta, StoryObj } from 'storybook-vue3-rsbuild';
import { onBeforeUnmount } from 'vue';
import CodeBlock from './CodeBlock.vue';
import type { CodeBlockProps } from './model/types';

const CLAUDE =
  // biome-ignore lint/suspicious/noTemplateCurlyInString: текст команды для терминала, `${…}` раскрывает оболочка, а не JS
  "claude mcp add --transport http --scope user ambt https://ambt.app/api/mcp --header 'Authorization: Bearer ${AMBT_PAT}'";

const CURSOR = `{
  "mcpServers": {
    "ambt": {
      "url": "https://ambt.app/api/mcp",
      "headers": { "Authorization": "Bearer \${env:AMBT_PAT}" }
    }
  }
}`;

const claude = {
  copyLabel: 'Копировать',
  copiedLabel: 'Скопировано',
  copyAriaLabel: 'Копировать команду',
  copiedAriaLabel: 'Команда скопирована',
  code: CLAUDE,
};

const cursor = {
  copyLabel: 'Копировать',
  copiedLabel: 'Скопировано',
  copyAriaLabel: 'Копировать настройки',
  copiedAriaLabel: 'Настройки скопированы',
  caption: '~/.cursor/mcp.json',
  code: CURSOR,
};

/** Команда Claude Code и файл Cursor; `broken` — буфер недоступен на время стори. */
const blocks = (width: number, broken = false) => ({
  components: { CodeBlock },
  setup: () => {
    if (broken) {
      const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
      onBeforeUnmount(() => {
        if (original) {
          Object.defineProperty(navigator, 'clipboard', original);
        } else {
          Reflect.deleteProperty(navigator, 'clipboard');
        }
      });
    }
    return { claude, cursor, width };
  },
  template: `
    <div :style="{ width: width + 'px', display: 'flex', flexDirection: 'column', gap: '16px' }">
      <CodeBlock v-bind="claude" />
      <CodeBlock v-bind="cursor" />
    </div>
  `,
});

const meta = {
  title: 'UI/CodeBlock',
  component: CodeBlock,
  parameters: { layout: 'centered' },
} satisfies Meta<CodeBlockProps>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * K-35: команда в одну строку прокручивается вбок, кнопка в шапке не уезжает;
 * файл Cursor — многострочный. Нажатие — «Скопировано» на 2 секунды.
 */
export const ClaudeCodeAndCursor: Story = { args: claude, render: () => blocks(480) };

/** K-35 · узко (NF-13.15, лист 375). */
export const Narrow: Story = { args: claude, render: () => blocks(343) };

/** Буфер недоступен — код выделен и в фокусе, строки нет (ответ 4 владельца). */
export const ClipboardUnavailable: Story = { args: claude, render: () => blocks(480, true) };
