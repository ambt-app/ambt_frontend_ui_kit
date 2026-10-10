import { type ReactNode, useLayoutEffect, useState } from 'react';
import type { Meta, StoryObj } from 'storybook-react-rsbuild';
import { CodeBlock } from './CodeBlock';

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

const labels = { copyLabel: 'Копировать', copiedLabel: 'Скопировано' };

/** Буфер недоступен: на время стори `navigator.clipboard` отказывает. */
const BrokenClipboard = ({ children }: { children: ReactNode }) => {
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    setReady(true);
    return () => {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original);
      } else {
        Reflect.deleteProperty(navigator, 'clipboard');
      }
    };
  }, []);
  return ready ? children : null;
};

const Blocks = ({ width = 480 }: { width?: number }) => (
  <div style={{ width, display: 'flex', flexDirection: 'column', gap: 16 }}>
    <CodeBlock
      {...labels}
      copyAriaLabel="Копировать команду"
      copiedAriaLabel="Команда скопирована"
      code={CLAUDE}
    />
    <CodeBlock
      {...labels}
      caption="~/.cursor/mcp.json"
      copyAriaLabel="Копировать настройки"
      copiedAriaLabel="Настройки скопированы"
      code={CURSOR}
    />
  </div>
);

// Тип аннотирован явно: с `satisfies` tsc не может назвать выводимый тип (TS2742).
const meta: Meta<typeof CodeBlock> = {
  title: 'UI/CodeBlock',
  component: CodeBlock,
  parameters: { layout: 'centered' },
};

export default meta;

type Story = StoryObj<typeof CodeBlock>;

/**
 * K-35: команда Claude Code в одну строку прокручивается вбок, кнопка в шапке
 * не уезжает; файл Cursor — многострочный. Нажатие — «Скопировано» на 2 секунды.
 */
export const ClaudeCodeAndCursor: Story = { render: () => <Blocks /> };

/** K-35 · узко (NF-13.15, лист 375). */
export const Narrow: Story = { render: () => <Blocks width={343} /> };

/** Буфер недоступен — код выделен и в фокусе, строки нет (ответ 4 владельца). */
export const ClipboardUnavailable: Story = {
  render: () => (
    <BrokenClipboard>
      <Blocks />
    </BrokenClipboard>
  ),
};
